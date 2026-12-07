<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ChevronLeft, ChevronRight, Users, UserPlus } from 'lucide-vue-next'
import MemberDetailDrawer from '@/components/admin/MemberDetailDrawer.vue'
import { useAuthStore } from '@/stores/auth'
import { useMembersStore } from '@/stores/members'
import { formatTimeOnly, parseDate, toLocalDateKey } from '@/utils/date'
import type { MemberUser } from '@/types/api'

const auth = useAuthStore()
const members = useMembersStore()

const today = new Date()
const todayKey = toLocalDateKey(today)

const currentYear = ref(today.getFullYear())
const currentMonth = ref(today.getMonth())
const selectedKey = ref(todayKey)
const selectedMember = ref<MemberUser | null>(null)

const weekdayHeaders = ['一', '二', '三', '四', '五', '六', '日']
const fullWeekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

const membersByDay = computed(() => {
  const map = new Map<string, MemberUser[]>()
  members.list.forEach((m) => {
    const d = parseDate(m.createTime)
    if (!d) return
    const key = toLocalDateKey(d)
    const bucket = map.get(key)
    if (bucket) bucket.push(m)
    else map.set(key, [m])
  })
  return map
})

interface DayCell {
  key: string
  date: Date
  day: number
  inMonth: boolean
  isToday: boolean
  joined: MemberUser[]
}

const monthCells = computed<DayCell[]>(() => {
  const first = new Date(currentYear.value, currentMonth.value, 1)
  const startOffset = (first.getDay() + 6) % 7
  const start = new Date(currentYear.value, currentMonth.value, 1 - startOffset)
  const cells: DayCell[] = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const key = toLocalDateKey(d)
    cells.push({
      key,
      date: d,
      day: d.getDate(),
      inMonth: d.getMonth() === currentMonth.value,
      isToday: key === todayKey,
      joined: membersByDay.value.get(key) ?? [],
    })
  }
  return cells
})

const monthNewCount = computed(() =>
  monthCells.value.filter((c) => c.inMonth).reduce((acc, c) => acc + c.joined.length, 0),
)

const selectedDateObj = computed(() => {
  const [y, m, d] = selectedKey.value.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
})

const selectedDayMembers = computed(() => membersByDay.value.get(selectedKey.value) ?? [])

function prevMonth() {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
}

function nextMonth() {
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
}

function selectDay(cell: DayCell) {
  selectedKey.value = cell.key
  if (!cell.inMonth) {
    currentYear.value = cell.date.getFullYear()
    currentMonth.value = cell.date.getMonth()
  }
}

onMounted(() => {
  if (members.list.length === 0) members.fetchMembers().catch(() => {})
})
</script>

<template>
  <div class="admin-calendar">
    <header class="cal-head">
      <div class="cal-head-left">
        <h1 class="cal-title">{{ currentYear }} 年 {{ currentMonth + 1 }} 月</h1>
        <div class="nav-controls">
          <button type="button" class="icon-btn" aria-label="上个月" @click="prevMonth">
            <ChevronLeft :size="17" />
          </button>
          <button type="button" class="btn btn-sm btn-secondary" @click="jumpToday">今天</button>
          <button type="button" class="icon-btn" aria-label="下个月" @click="nextMonth">
            <ChevronRight :size="17" />
          </button>
        </div>
      </div>

      <span class="chip">
        <UserPlus :size="13" class="chip-ico" />
        <span class="mono">本月新增 {{ monthNewCount }}</span>
      </span>
    </header>

    <section class="month-layout">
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
              active: cell.joined.length > 0,
            }"
            @click="selectDay(cell)"
          >
            <div class="day-top">
              <span class="day-num mono">{{ cell.day }}</span>
              <span v-if="cell.joined.length > 0" class="day-badge mono">
                +{{ cell.joined.length }}
              </span>
            </div>

            <div class="day-avatars">
              <span
                v-for="m in cell.joined.slice(0, 3)"
                :key="m.id"
                class="tiny-avatar"
                :title="m.username"
              >
                {{ m.username.slice(0, 1).toUpperCase() }}
              </span>
            </div>
          </button>
        </div>
      </div>

      <aside class="card focus-panel">
        <div class="focus-head">
          <span class="focus-day-big mono">{{ String(selectedDateObj.getDate()).padStart(2, '0') }}</span>
          <div>
            <div class="focus-month">
              {{ selectedDateObj.getFullYear() }} 年 {{ selectedDateObj.getMonth() + 1 }} 月
            </div>
            <div class="focus-weekday">{{ fullWeekdays[selectedDateObj.getDay()] }}</div>
          </div>
        </div>

        <div v-if="selectedDayMembers.length === 0" class="day-empty">
          <Users :size="24" class="empty-ico" />
          <span>当日无新成员加入</span>
        </div>

        <div v-else class="joined-list">
          <button
            v-for="m in selectedDayMembers"
            :key="m.id"
            type="button"
            class="joined-row"
            @click="selectedMember = m"
          >
            <span class="joined-time mono">{{ formatTimeOnly(m.createTime) }}</span>
            <span class="joined-avatar">{{ m.username.slice(0, 2).toUpperCase() }}</span>
            <span class="joined-name">{{ m.username }}</span>
            <span class="badge" :class="m.role === 'ADMIN' ? 'badge-accent' : 'badge-neutral'">
              {{ m.role === 'ADMIN' ? '管理员' : '成员' }}
            </span>
          </button>
        </div>
      </aside>
    </section>

    <MemberDetailDrawer
      :member="selectedMember"
      :is-self="selectedMember?.id === auth.user?.id"
      @close="selectedMember = null"
    />
  </div>
</template>

<style scoped>
.admin-calendar {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.cal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.cal-head-left {
  display: flex;
  align-items: center;
  gap: 12px;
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

.chip {
  height: 30px;
  padding: 0 12px;
  border-radius: var(--radius-pill);
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
}

.chip-ico {
  color: var(--accent);
}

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
  min-height: 82px;
  padding: 8px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  text-align: left;
  transition: all var(--t-fast) ease;
}

.day-cell:hover {
  border-color: var(--border-default);
}

.day-cell.muted {
  opacity: 0.42;
}

.day-cell.active {
  background: rgba(212, 96, 60, 0.055);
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
}

.day-cell.today .day-num {
  background: var(--accent);
  color: #ffffff;
}

.day-badge {
  font-size: 10.5px;
  font-weight: 600;
  color: var(--accent);
}

.day-avatars {
  display: flex;
  gap: 4px;
}

.tiny-avatar {
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 10px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.focus-panel {
  padding: 20px;
  min-height: 400px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.focus-head {
  display: flex;
  align-items: center;
  gap: 14px;
}

.focus-day-big {
  font-size: 38px;
  font-weight: 700;
  line-height: 1;
  color: var(--accent);
}

.focus-month {
  font-size: 13.5px;
  font-weight: 600;
}

.focus-weekday {
  font-size: 12px;
  color: var(--text-muted);
}

.day-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--text-muted);
  font-size: 13px;
}

.empty-ico {
  opacity: 0.5;
}

.joined-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.joined-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 11px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  text-align: left;
  transition: all var(--t-fast) ease;
}

.joined-row:hover {
  border-color: var(--border-default);
  background: var(--bg-surface-hover);
}

.joined-time {
  font-size: 11px;
  color: var(--text-muted);
}

.joined-avatar {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  background: var(--bg-subtle);
  font-size: 10.5px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.joined-name {
  flex: 1;
  font-size: 13.5px;
  font-weight: 500;
}

@media (max-width: 1040px) {
  .month-layout {
    grid-template-columns: 1fr;
  }
}
</style>
