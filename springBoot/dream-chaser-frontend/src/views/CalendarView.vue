<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  Loader2,
  CalendarDays,
  Grid2x2,
  Pencil,
  CheckCircle2,
} from 'lucide-vue-next'
import TaskCheckbox from '@/components/common/TaskCheckbox.vue'
import TaskEditDrawer from '@/components/tasks/TaskEditDrawer.vue'
import { useTaskStore } from '@/stores/tasks'
import { useToastStore } from '@/stores/toast'
import { formatTimeOnly, parseDate, toLocalDateKey } from '@/utils/date'
import { ApiError, type Task } from '@/types/api'

const tasks = useTaskStore()
const toast = useToastStore()

const today = new Date()
const todayKey = toLocalDateKey(today)

const viewMode = ref<'month' | 'year'>('month')
const currentYear = ref(today.getFullYear())
const currentMonth = ref(today.getMonth()) // 0-11
const selectedKey = ref(todayKey)
const quickName = ref('')
const creating = ref(false)
const editingTask = ref<Task | null>(null)

const weekdayHeaders = ['一', '二', '三', '四', '五', '六', '日']
const fullWeekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

// Group all tasks by YYYY-MM-DD
const tasksByDay = computed(() => {
  const map = new Map<string, Task[]>()
  tasks.allTasks.forEach((task) => {
    const d = parseDate(task.createTime)
    if (!d) return
    const key = toLocalDateKey(d)
    const bucket = map.get(key)
    if (bucket) bucket.push(task)
    else map.set(key, [task])
  })
  map.forEach((bucket) => {
    bucket.sort((a, b) => (a.createTime ?? '').localeCompare(b.createTime ?? '') || a.id - b.id)
  })
  return map
})

// Streak calculation (consecutive days with at least 1 task ending today or yesterday)
const currentStreak = computed(() => {
  let streak = 0
  const cursor = new Date()
  if (!tasksByDay.value.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
  }
  while (tasksByDay.value.has(toLocalDateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
})

interface CalendarCell {
  key: string
  date: Date
  day: number
  inMonth: boolean
  isToday: boolean
  tasks: Task[]
  doneCount: number
  ratio: number
}

// 42-day Monday-first grid for currentYear / currentMonth
const monthCells = computed<CalendarCell[]>(() => {
  const firstOfMonth = new Date(currentYear.value, currentMonth.value, 1)
  const startOffset = (firstOfMonth.getDay() + 6) % 7 // Mon=0 .. Sun=6
  const startDate = new Date(currentYear.value, currentMonth.value, 1 - startOffset)

  const cells: CalendarCell[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(startDate)
    d.setDate(startDate.getDate() + i)
    const key = toLocalDateKey(d)
    const dayTasks = tasksByDay.value.get(key) ?? []
    const doneCount = dayTasks.filter((t) => t.completed).length
    cells.push({
      key,
      date: d,
      day: d.getDate(),
      inMonth: d.getMonth() === currentMonth.value,
      isToday: key === todayKey,
      tasks: dayTasks,
      doneCount,
      ratio: dayTasks.length > 0 ? doneCount / dayTasks.length : 0,
    })
  }
  return cells
})

const monthStats = computed(() => {
  const inMonth = monthCells.value.filter((c) => c.inMonth)
  let total = 0
  let done = 0
  let activeDays = 0
  inMonth.forEach((c) => {
    total += c.tasks.length
    done += c.doneCount
    if (c.tasks.length > 0) activeDays += 1
  })
  return {
    total,
    done,
    activeDays,
    rate: total > 0 ? Math.round((done / total) * 100) : 0,
  }
})

const selectedDateObj = computed(() => {
  const [y, m, d] = selectedKey.value.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
})

const selectedDayTasks = computed(() => tasksByDay.value.get(selectedKey.value) ?? [])
const selectedDoneCount = computed(
  () => selectedDayTasks.value.filter((t) => t.completed).length,
)
const isSelectedToday = computed(() => selectedKey.value === todayKey)

// Year Footprint View Data
const yearSummary = computed(() => {
  const prefix = `${currentYear.value}-`
  let total = 0
  let done = 0
  let activeDays = 0
  let longestStreak = 0
  let running = 0

  const jan1 = new Date(currentYear.value, 0, 1)
  const dec31 = new Date(currentYear.value, 11, 31)
  const cursor = new Date(jan1)

  while (cursor <= dec31) {
    const key = toLocalDateKey(cursor)
    const list = tasksByDay.value.get(key) ?? []
    if (list.length > 0) {
      activeDays += 1
      total += list.length
      done += list.filter((t) => t.completed).length
      running += 1
      if (running > longestStreak) longestStreak = running
    } else {
      running = 0
    }
    cursor.setDate(cursor.getDate() + 1)
  }

  // Monthly cards
  const months = Array.from({ length: 12 }, (_, idx) => {
    const mStr = String(idx + 1).padStart(2, '0')
    const monthPrefix = `${prefix}${mStr}-`
    let mTotal = 0
    let mDone = 0
    tasksByDay.value.forEach((list, k) => {
      if (k.startsWith(monthPrefix)) {
        mTotal += list.length
        mDone += list.filter((t) => t.completed).length
      }
    })
    return {
      monthIndex: idx,
      label: `${idx + 1} 月`,
      total: mTotal,
      done: mDone,
      rate: mTotal > 0 ? Math.round((mDone / mTotal) * 100) : 0,
    }
  })

  return { total, done, activeDays, longestStreak, months }
})

interface HeatmapDay {
  key: string
  inYear: boolean
  count: number
  done: number
  level: 0 | 1 | 2 | 3 | 4
}

const yearWeeks = computed<HeatmapDay[][]>(() => {
  const jan1 = new Date(currentYear.value, 0, 1)
  const startOffset = (jan1.getDay() + 6) % 7
  const start = new Date(currentYear.value, 0, 1 - startOffset)

  const dec31 = new Date(currentYear.value, 11, 31)
  const weeks: HeatmapDay[][] = []
  const cursor = new Date(start)

  while (cursor <= dec31 || weeks.length < 52) {
    const col: HeatmapDay[] = []
    for (let r = 0; r < 7; r++) {
      const key = toLocalDateKey(cursor)
      const inYear = cursor.getFullYear() === currentYear.value
      const list = inYear ? tasksByDay.value.get(key) ?? [] : []
      const count = list.length
      const done = list.filter((t) => t.completed).length
      let level: 0 | 1 | 2 | 3 | 4 = 0
      if (count >= 5) level = 4
      else if (count >= 3) level = 3
      else if (count === 2) level = 2
      else if (count === 1) level = 1
      col.push({ key, inYear, count, done, level })
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(col)
    if (cursor > dec31) break
  }
  return weeks
})

function prevPeriod() {
  if (viewMode.value === 'year') {
    currentYear.value -= 1
    return
  }
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
}

function nextPeriod() {
  if (viewMode.value === 'year') {
    currentYear.value += 1
    return
  }
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value += 1
  } else {
    currentMonth.value += 1
  }
}

function jumpToday() {
  currentYear.value = today.getFullYear()
  currentMonth.value = today.getMonth()
  selectedKey.value = todayKey
  viewMode.value = 'month'
}

function selectDay(cell: CalendarCell) {
  selectedKey.value = cell.key
  if (!cell.inMonth) {
    currentYear.value = cell.date.getFullYear()
    currentMonth.value = cell.date.getMonth()
  }
}

function jumpFromHeatmap(day: HeatmapDay) {
  if (!day.inYear) return
  const [y, m] = day.key.split('-').map(Number)
  currentYear.value = y!
  currentMonth.value = m! - 1
  selectedKey.value = day.key
  viewMode.value = 'month'
}

function openMonthFromYear(monthIndex: number) {
  currentMonth.value = monthIndex
  selectedKey.value = `${currentYear.value}-${String(monthIndex + 1).padStart(2, '0')}-01`
  viewMode.value = 'month'
}

async function handleQuickAdd() {
  const name = quickName.value.trim()
  if (!name || creating.value) return
  creating.value = true
  try {
    await tasks.createTask(name)
    quickName.value = ''
    selectedKey.value = todayKey
    toast.success('已添加至今日')
  } catch (err) {
    toast.error(err instanceof ApiError ? err.message : '创建失败')
  } finally {
    creating.value = false
  }
}

async function handleToggle(task: Task) {
  try {
    await tasks.toggleTask(task)
  } catch (err) {
    toast.error(err instanceof ApiError ? err.message : '更新失败')
  }
}

// Mini ring geometry for day cell (r = 5.5, circumference ≈ 34.56)
const miniCircumference = 2 * Math.PI * 5.5

onMounted(() => {
  tasks.fetchAll().catch((err) => {
    if (err instanceof ApiError && err.status !== 401) {
      toast.error(err.message)
    }
  })
})
</script>

<template>
  <div class="calendar-page">
    <!-- Top Control Strip -->
    <header class="cal-head">
      <div class="cal-head-left">
        <h1 class="cal-title">
          <template v-if="viewMode === 'month'">
            {{ currentYear }} 年 {{ currentMonth + 1 }} 月
          </template>
          <template v-else>
            {{ currentYear }} 年度足迹
          </template>
        </h1>

        <div class="nav-controls">
          <button type="button" class="icon-btn" aria-label="上一周期" @click="prevPeriod">
            <ChevronLeft :size="17" />
          </button>
          <button type="button" class="btn btn-sm btn-secondary" @click="jumpToday">今天</button>
          <button type="button" class="icon-btn" aria-label="下一周期" @click="nextPeriod">
            <ChevronRight :size="17" />
          </button>
        </div>
      </div>

      <div class="cal-head-right">
        <div class="rhythm-chips">
          <span class="chip">
            <Flame :size="13" class="flame" />
            <span class="mono">连续 {{ currentStreak }} 天</span>
          </span>
          <span v-if="viewMode === 'month'" class="chip mono">
            本月 {{ monthStats.rate }}%
          </span>
        </div>

        <div class="pill-group">
          <button
            type="button"
            class="pill-btn"
            :class="{ active: viewMode === 'month' }"
            @click="viewMode = 'month'"
          >
            <CalendarDays :size="13" />
            <span>月历</span>
          </button>
          <button
            type="button"
            class="pill-btn"
            :class="{ active: viewMode === 'year' }"
            @click="viewMode = 'year'"
          >
            <Grid2x2 :size="13" />
            <span>年度足迹</span>
          </button>
        </div>
      </div>
    </header>

    <!-- MONTH RHYTHM VIEW -->
    <section v-if="viewMode === 'month'" class="month-layout">
      <!-- Monthly Grid Card -->
      <div class="card grid-card">
        <div class="weekday-row">
          <span v-for="w in weekdayHeaders" :key="w" class="weekday-cell">{{ w }}</span>
        </div>

        <div class="days-grid">
          <button
            v-for="cell in monthCells"
            :key="cell.key"
            type="button"
            class="day-cell"
            :class="{
              muted: !cell.inMonth,
              today: cell.isToday,
              selected: cell.key === selectedKey,
              'all-done': cell.tasks.length > 0 && cell.ratio === 1,
              'has-pending': cell.tasks.length > 0 && cell.ratio < 1,
            }"
            @click="selectDay(cell)"
          >
            <div class="day-top">
              <span class="day-num mono">{{ cell.day }}</span>

              <!-- Miniature Completion Ring -->
              <svg
                v-if="cell.tasks.length > 0"
                viewBox="0 0 16 16"
                class="mini-ring"
                :title="`${cell.doneCount}/${cell.tasks.length}`"
              >
                <circle
                  cx="8"
                  cy="8"
                  r="5.5"
                  fill="none"
                  stroke="var(--border-default)"
                  stroke-width="2"
                />
                <circle
                  cx="8"
                  cy="8"
                  r="5.5"
                  fill="none"
                  :stroke="cell.ratio === 1 ? 'var(--success)' : 'var(--accent)'"
                  stroke-width="2"
                  stroke-linecap="round"
                  :stroke-dasharray="miniCircumference"
                  :stroke-dashoffset="miniCircumference * (1 - cell.ratio)"
                />
              </svg>
            </div>

            <div class="day-items">
              <div
                v-for="t in cell.tasks.slice(0, 2)"
                :key="t.id"
                class="day-pill"
                :class="{ done: t.completed }"
              >
                <span class="pill-dot" />
                <span class="pill-text">{{ t.name }}</span>
              </div>
              <div v-if="cell.tasks.length > 2" class="day-more mono">
                +{{ cell.tasks.length - 2 }}
              </div>
            </div>
          </button>
        </div>
      </div>

      <!-- Right Day Focus Panel -->
      <aside class="card focus-panel">
        <div class="focus-head">
          <div class="focus-date-hero">
            <span class="focus-day-big mono">{{ String(selectedDateObj.getDate()).padStart(2, '0') }}</span>
            <div class="focus-date-meta">
              <div class="focus-month-year">
                {{ selectedDateObj.getFullYear() }} 年 {{ selectedDateObj.getMonth() + 1 }} 月
              </div>
              <div class="focus-weekday">
                {{ fullWeekdays[selectedDateObj.getDay()] }}
                <span v-if="isSelectedToday" class="badge badge-accent">今天</span>
              </div>
            </div>
          </div>

          <span v-if="selectedDayTasks.length > 0" class="focus-ratio mono">
            {{ selectedDoneCount }} / {{ selectedDayTasks.length }}
          </span>
        </div>

        <div v-if="selectedDayTasks.length > 0" class="day-progress-track">
          <div
            class="day-progress-fill"
            :style="{ width: `${Math.round((selectedDoneCount / selectedDayTasks.length) * 100)}%` }"
          />
        </div>

        <!-- Inline Quick Add when focused on Today -->
        <form v-if="isSelectedToday" class="day-add-form" @submit.prevent="handleQuickAdd">
          <Plus :size="15" class="add-ico" />
          <input
            v-model="quickName"
            type="text"
            class="day-add-input"
            placeholder="为今天添加任务..."
            :disabled="creating"
          />
          <button
            type="submit"
            class="btn btn-sm btn-primary"
            :disabled="!quickName.trim() || creating"
          >
            <Loader2 v-if="creating" :size="12" class="spin" />
            <span v-else>添加</span>
          </button>
        </form>

        <!-- Timeline List -->
        <div v-if="selectedDayTasks.length === 0" class="day-empty">
          <CheckCircle2 :size="24" class="empty-ico" />
          <span>这一天暂无记录</span>
          <button
            v-if="!isSelectedToday"
            type="button"
            class="btn btn-sm btn-secondary"
            @click="jumpToday"
          >
            回到今天
          </button>
        </div>

        <div v-else class="timeline-list">
          <div
            v-for="task in selectedDayTasks"
            :key="task.id"
            class="timeline-row"
            :class="{ completed: task.completed }"
            @click="editingTask = task"
          >
            <span class="timeline-time mono">{{ formatTimeOnly(task.createTime) }}</span>
            <TaskCheckbox
              :checked="task.completed"
              :loading="tasks.mutatingIds.has(task.id)"
              @toggle="handleToggle(task)"
            />
            <span class="timeline-name">{{ task.name }}</span>
            <button
              type="button"
              class="icon-btn edit-ico"
              aria-label="编辑"
              @click.stop="editingTask = task"
            >
              <Pencil :size="13" />
            </button>
          </div>
        </div>
      </aside>
    </section>

    <!-- YEAR FOOTPRINT VIEW -->
    <section v-else class="year-layout">
      <div class="year-stats">
        <div class="card stat-card">
          <span class="stat-label">年度任务</span>
          <span class="stat-val mono">{{ yearSummary.total }}</span>
        </div>
        <div class="card stat-card">
          <span class="stat-label">已完成</span>
          <span class="stat-val mono">{{ yearSummary.done }}</span>
        </div>
        <div class="card stat-card">
          <span class="stat-label">活跃天数</span>
          <span class="stat-val mono">{{ yearSummary.activeDays }}</span>
        </div>
        <div class="card stat-card">
          <span class="stat-label">最长连续</span>
          <span class="stat-val mono">{{ yearSummary.longestStreak }} 天</span>
        </div>
      </div>

      <!-- Annual Activity Mosaic -->
      <div class="card heatmap-card">
        <div class="heatmap-head">
          <span class="heatmap-title">每日足迹</span>
          <div class="heat-legend">
            <span>少</span>
            <i class="sq l0" />
            <i class="sq l1" />
            <i class="sq l2" />
            <i class="sq l3" />
            <i class="sq l4" />
            <span>多</span>
          </div>
        </div>

        <div class="heatmap-scroll">
          <div class="heatmap-grid">
            <div v-for="(week, wi) in yearWeeks" :key="wi" class="heat-col">
              <button
                v-for="day in week"
                :key="day.key"
                type="button"
                class="heat-cell"
                :class="[`l${day.level}`, { ghost: !day.inYear, today: day.key === todayKey }]"
                :disabled="!day.inYear"
                :title="day.inYear ? `${day.key} · ${day.count} 项任务（已完成 ${day.done}）` : ''"
                @click="jumpFromHeatmap(day)"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- 12 Months Rhythm Grid -->
      <div class="months-grid">
        <button
          v-for="m in yearSummary.months"
          :key="m.monthIndex"
          type="button"
          class="card month-mini-card"
          @click="openMonthFromYear(m.monthIndex)"
        >
          <div class="mm-top">
            <span class="mm-label">{{ m.label }}</span>
            <span class="mm-count mono">{{ m.total }}</span>
          </div>
          <div class="mm-bar">
            <div class="mm-bar-fill" :style="{ width: `${m.rate}%` }" />
          </div>
          <div class="mm-foot mono">
            {{ m.total > 0 ? `${m.done}/${m.total} · ${m.rate}%` : '—' }}
          </div>
        </button>
      </div>
    </section>

    <TaskEditDrawer :task="editingTask" @close="editingTask = null" />
  </div>
</template>

<style scoped>
.calendar-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.cal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}

.cal-head-left,
.cal-head-right {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.cal-title {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.025em;
}

.nav-controls {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.rhythm-chips {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.chip {
  height: 30px;
  padding: 0 11px;
  border-radius: var(--radius-pill);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 500;
  color: var(--text-secondary);
}

.flame {
  color: var(--accent);
}

.pill-group {
  display: inline-flex;
  padding: 3px;
  border-radius: 10px;
  background: var(--bg-subtle);
  gap: 2px;
}

.pill-btn {
  height: 30px;
  padding: 0 11px;
  border-radius: 7px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--text-secondary);
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: all var(--t-fast) ease;
}

.pill-btn.active {
  background: var(--bg-surface);
  color: var(--text-primary);
  font-weight: 600;
  box-shadow: var(--shadow-xs);
}

/* Month View Layout */
.month-layout {
  display: grid;
  grid-template-columns: 1.65fr 1fr;
  gap: 16px;
  align-items: start;
}

.grid-card {
  padding: 16px;
}

.weekday-row {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  margin-bottom: 8px;
}

.weekday-cell {
  text-align: center;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  padding: 4px 0;
}

.days-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 6px;
}

.day-cell {
  min-height: 92px;
  padding: 8px 7px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
  transition: all var(--t-fast) var(--ease-out);
}

.day-cell:hover {
  border-color: var(--border-default);
  background: var(--bg-surface-hover);
}

.day-cell.muted {
  opacity: 0.42;
}

.day-cell.all-done {
  background: rgba(42, 133, 100, 0.055);
}

.day-cell.has-pending {
  background: rgba(212, 96, 60, 0.045);
}

.day-cell.selected {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-ring);
  background: var(--bg-surface);
}

.day-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.day-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-primary);
}

.day-cell.today .day-num {
  background: var(--accent);
  color: #ffffff;
}

.mini-ring {
  width: 15px;
  height: 15px;
  transform: rotate(-90deg);
}

.day-items {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.day-pill {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 5px;
  border-radius: 5px;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  font-size: 10.5px;
  color: var(--text-primary);
  min-width: 0;
}

.pill-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.day-pill.done .pill-dot {
  background: var(--success);
}

.day-pill.done .pill-text {
  text-decoration: line-through;
  color: var(--text-muted);
}

.pill-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.day-more {
  font-size: 10px;
  color: var(--text-muted);
  padding-left: 4px;
}

/* Right Focus Panel */
.focus-panel {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 420px;
}

.focus-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.focus-date-hero {
  display: flex;
  align-items: center;
  gap: 14px;
}

.focus-day-big {
  font-size: 38px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--accent);
}

.focus-date-meta {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.focus-month-year {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
}

.focus-weekday {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.focus-ratio {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.day-progress-track {
  height: 5px;
  border-radius: 999px;
  background: var(--bg-subtle);
  overflow: hidden;
}

.day-progress-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--success);
  transition: width 360ms var(--ease-out);
}

.day-add-form {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 5px 5px 11px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  border: 1px solid var(--border-default);
}

.day-add-form:focus-within {
  background: var(--bg-surface);
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-ring);
}

.add-ico {
  color: var(--text-muted);
  flex-shrink: 0;
}

.day-add-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  font-size: 13px;
  outline: none;
}

.day-empty {
  flex: 1;
  padding: 40px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--text-muted);
  font-size: 13px;
}

.empty-ico {
  opacity: 0.5;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.timeline-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 11px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  cursor: pointer;
  transition: all var(--t-fast) ease;
}

.timeline-row:hover {
  border-color: var(--border-default);
  background: var(--bg-surface-hover);
}

.timeline-time {
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.timeline-name {
  flex: 1;
  min-width: 0;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.timeline-row.completed .timeline-name {
  text-decoration: line-through;
  color: var(--text-muted);
}

.edit-ico {
  opacity: 0;
  width: 26px;
  height: 26px;
}

.timeline-row:hover .edit-ico {
  opacity: 1;
}

/* Year Footprint View */
.year-layout {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.year-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
}

.stat-card {
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-label {
  font-size: 12.5px;
  color: var(--text-secondary);
}

.stat-val {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.025em;
}

.heatmap-card {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.heatmap-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.heatmap-title {
  font-size: 14.5px;
  font-weight: 600;
}

.heat-legend {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.sq {
  width: 11px;
  height: 11px;
  border-radius: 3px;
  display: inline-block;
}

.heatmap-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
}

.heatmap-grid {
  display: inline-flex;
  gap: 4px;
}

.heat-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.heat-cell {
  width: 13px;
  height: 13px;
  border-radius: 3px;
  transition: transform 110ms ease;
}

.heat-cell:hover:not(:disabled) {
  transform: scale(1.22);
}

.heat-cell.ghost {
  opacity: 0;
  pointer-events: none;
}

.heat-cell.today {
  outline: 1.5px solid var(--text-primary);
  outline-offset: 1px;
}

.l0 {
  background: var(--bg-subtle);
}
.l1 {
  background: rgba(212, 96, 60, 0.28);
}
.l2 {
  background: rgba(212, 96, 60, 0.52);
}
.l3 {
  background: rgba(212, 96, 60, 0.78);
}
.l4 {
  background: var(--accent);
}

.months-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}

.month-mini-card {
  padding: 15px 16px;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 10px;
  transition: transform var(--t-fast) ease, border-color var(--t-fast) ease;
}

.month-mini-card:hover {
  transform: translateY(-2px);
  border-color: var(--accent);
}

.mm-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.mm-label {
  font-size: 13.5px;
  font-weight: 600;
}

.mm-count {
  font-size: 12.5px;
  color: var(--text-secondary);
}

.mm-bar {
  height: 5px;
  border-radius: 999px;
  background: var(--bg-subtle);
  overflow: hidden;
}

.mm-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--accent);
}

.mm-foot {
  font-size: 11.5px;
  color: var(--text-muted);
}

@media (max-width: 1040px) {
  .month-layout {
    grid-template-columns: 1fr;
  }

  .year-stats,
  .months-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 640px) {
  .day-cell {
    min-height: 66px;
    padding: 5px;
  }

  .day-items {
    display: none;
  }
}
</style>
