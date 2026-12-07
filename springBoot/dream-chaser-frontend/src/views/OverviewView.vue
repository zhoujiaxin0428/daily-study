<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Plus,
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  ListTodo,
  CalendarPlus,
  Loader2,
  Pencil,
} from 'lucide-vue-next'
import TaskCheckbox from '@/components/common/TaskCheckbox.vue'
import TaskEditDrawer from '@/components/tasks/TaskEditDrawer.vue'
import { useAuthStore } from '@/stores/auth'
import { useTaskStore } from '@/stores/tasks'
import { useToastStore } from '@/stores/toast'
import { formatRelativeTime, getTimeGreeting } from '@/utils/date'
import { ApiError, type Task } from '@/types/api'

const router = useRouter()
const auth = useAuthStore()
const tasks = useTaskStore()
const toast = useToastStore()

const quickTaskName = ref('')
const creating = ref(false)
const editingTask = ref<Task | null>(null)

const greeting = computed(() => getTimeGreeting())
const todayLabel = computed(() => {
  const now = new Date()
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  return `${now.getMonth() + 1} 月 ${now.getDate()} 日 · ${weekdays[now.getDay()]}`
})

const ringRadius = 46
const ringCircumference = 2 * Math.PI * ringRadius
const ringOffset = computed(
  () => ringCircumference - (tasks.completionRate / 100) * ringCircumference,
)

async function handleQuickCreate() {
  const name = quickTaskName.value.trim()
  if (!name || creating.value) return
  creating.value = true
  try {
    await tasks.createTask(name)
    quickTaskName.value = ''
    toast.success('已添加任务')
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
    toast.error(err instanceof ApiError ? err.message : '更新失败', undefined, {
      actionLabel: '刷新',
      onAction: () => tasks.refreshAll(),
    })
  }
}

function goTasks(completed: boolean | null) {
  tasks.query.completed = completed
  tasks.query.page = 1
  router.push({ name: 'tasks' })
}

onMounted(() => {
  tasks.fetchAll().catch((err) => {
    if (err instanceof ApiError && err.status !== 401) {
      toast.error(err.message)
    }
  })
})
</script>

<template>
  <div class="overview-page">
    <!-- Top Bento Row -->
    <section class="bento-hero-grid">
      <div class="card hero-card">
        <div>
          <div class="hero-date mono">{{ todayLabel }}</div>
          <h1 class="hero-greeting">
            {{ greeting }}，{{ auth.user?.username || '朋友' }}
          </h1>
        </div>

        <form class="quick-capture" @submit.prevent="handleQuickCreate">
          <Plus :size="17" class="quick-icon" />
          <input
            v-model="quickTaskName"
            type="text"
            class="quick-input"
            placeholder="记录一个新任务..."
            :disabled="creating"
          />
          <button
            type="submit"
            class="btn btn-sm btn-primary quick-submit"
            :disabled="!quickTaskName.trim() || creating"
          >
            <Loader2 v-if="creating" :size="13" class="spin" />
            <span>添加</span>
          </button>
        </form>
      </div>

      <div class="card ring-card">
        <div class="ring-head">
          <span class="card-label">完成进度</span>
          <span class="ring-ratio mono">{{ tasks.completedCount }} / {{ tasks.totalCount }}</span>
        </div>
        <div class="ring-body">
          <div class="ring-svg-wrap">
            <svg viewBox="0 0 112 112" class="ring-svg">
              <circle
                cx="56"
                cy="56"
                :r="ringRadius"
                fill="none"
                stroke="var(--bg-subtle)"
                stroke-width="8.5"
              />
              <circle
                cx="56"
                cy="56"
                :r="ringRadius"
                fill="none"
                stroke="var(--accent)"
                stroke-width="8.5"
                stroke-linecap="round"
                :stroke-dasharray="ringCircumference"
                :stroke-dashoffset="ringOffset"
                class="ring-progress"
              />
            </svg>
            <div class="ring-center">
              <span class="ring-value mono">{{ tasks.completionRate }}%</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4 Minimal KPI Cards -->
    <section class="kpi-grid">
      <button type="button" class="card kpi-card" @click="goTasks(null)">
        <div class="kpi-top">
          <span class="kpi-label">全部任务</span>
          <span class="kpi-icon neutral"><ListTodo :size="15" /></span>
        </div>
        <div class="kpi-num mono">{{ tasks.totalCount }}</div>
      </button>

      <button type="button" class="card kpi-card" @click="goTasks(false)">
        <div class="kpi-top">
          <span class="kpi-label">待办中</span>
          <span class="kpi-icon warning"><CircleDashed :size="15" /></span>
        </div>
        <div class="kpi-num mono">{{ tasks.pendingCount }}</div>
      </button>

      <button type="button" class="card kpi-card" @click="goTasks(true)">
        <div class="kpi-top">
          <span class="kpi-label">已完成</span>
          <span class="kpi-icon success"><CheckCircle2 :size="15" /></span>
        </div>
        <div class="kpi-num mono">{{ tasks.completedCount }}</div>
      </button>

      <div class="card kpi-card static">
        <div class="kpi-top">
          <span class="kpi-label">今日新增</span>
          <span class="kpi-icon accent"><CalendarPlus :size="15" /></span>
        </div>
        <div class="kpi-num mono">{{ tasks.todayCount }}</div>
      </div>
    </section>

    <!-- Lower Bento Row -->
    <section class="bento-lower-grid">
      <div class="card focus-card">
        <div class="section-head">
          <h2 class="section-title">待办事项</h2>
          <button
            type="button"
            class="btn btn-sm btn-ghost"
            @click="router.push({ name: 'tasks' })"
          >
            全部
            <ArrowRight :size="14" />
          </button>
        </div>

        <div v-if="tasks.loadingAll && tasks.allTasks.length === 0" class="skeleton-list">
          <div v-for="n in 4" :key="n" class="skeleton-row" />
        </div>

        <div v-else-if="tasks.recentPendingTasks.length === 0" class="empty-focus">
          <CheckCircle2 :size="26" class="empty-icon" />
          <div class="empty-title">暂无待办</div>
        </div>

        <div v-else class="focus-list">
          <div
            v-for="task in tasks.recentPendingTasks"
            :key="task.id"
            class="focus-row"
            @click="editingTask = task"
          >
            <TaskCheckbox
              :checked="task.completed"
              :loading="tasks.mutatingIds.has(task.id)"
              @toggle="handleToggle(task)"
            />
            <span class="focus-name">{{ task.name }}</span>
            <span class="focus-time mono">{{ formatRelativeTime(task.createTime) }}</span>
            <button
              type="button"
              class="icon-btn row-action"
              aria-label="编辑"
              @click.stop="editingTask = task"
            >
              <Pencil :size="13" />
            </button>
          </div>
        </div>
      </div>

      <div class="card rhythm-card">
        <div class="section-head">
          <h2 class="section-title">近 7 日</h2>
          <div class="chart-legend">
            <span class="legend-item"><i class="swatch total" /> 新增</span>
            <span class="legend-item"><i class="swatch done" /> 已完成</span>
          </div>
        </div>

        <div class="bar-chart">
          <div
            v-for="day in tasks.lastSevenDaysActivity"
            :key="day.key"
            class="bar-col"
            :title="`${day.shortDay} · 新增 ${day.total}，已完成 ${day.done}`"
          >
            <span class="bar-count mono">{{ day.total || '' }}</span>
            <div class="bar-track">
              <div
                class="bar-fill"
                :class="{ empty: day.total === 0 }"
                :style="{ height: day.total === 0 ? '5px' : `${Math.max(16, day.heightPercent)}%` }"
              >
                <div
                  v-if="day.done > 0"
                  class="bar-done-inner"
                  :style="{ height: `${Math.round((day.done / day.total) * 100)}%` }"
                />
              </div>
            </div>
            <span class="bar-label">{{ day.label }}</span>
          </div>
        </div>
      </div>
    </section>

    <TaskEditDrawer :task="editingTask" @close="editingTask = null" />
  </div>
</template>

<style scoped>
.overview-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.bento-hero-grid {
  display: grid;
  grid-template-columns: 1.95fr 1fr;
  gap: 16px;
}

.hero-card {
  padding: 26px 28px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 24px;
  background:
    radial-gradient(440px circle at 96% 0%, var(--accent-soft), transparent 64%),
    var(--bg-surface);
}

.hero-date {
  font-size: 12px;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.hero-greeting {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--text-primary);
  line-height: 1.25;
}

.quick-capture {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 6px 6px 14px;
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
  border: 1px solid var(--border-default);
  transition: all var(--t-fast) var(--ease-out);
}

.quick-capture:focus-within {
  background: var(--bg-surface);
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-ring);
}

.quick-icon {
  color: var(--text-muted);
  flex-shrink: 0;
}

.quick-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  font-size: 14px;
  color: var(--text-primary);
  outline: none;
}

.quick-input::placeholder {
  color: var(--text-muted);
}

.quick-submit {
  height: 32px;
  padding: 0 14px;
  border-radius: 8px;
}

.ring-card {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.ring-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-secondary);
}

.ring-ratio {
  font-size: 12px;
  color: var(--text-muted);
}

.ring-body {
  display: grid;
  place-items: center;
  padding: 10px 0 4px;
}

.ring-svg-wrap {
  position: relative;
  width: 118px;
  height: 118px;
}

.ring-svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.ring-progress {
  transition: stroke-dashoffset 600ms var(--ease-out);
}

.ring-center {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}

.ring-value {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
}

.kpi-card {
  padding: 18px 20px;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: transform var(--t-fast) var(--ease-out), border-color var(--t-fast) ease,
    box-shadow var(--t-fast) ease;
}

.kpi-card:not(.static):hover {
  transform: translateY(-2px);
  border-color: var(--border-default);
  box-shadow: var(--shadow-md);
}

.kpi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.kpi-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.kpi-icon {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  display: grid;
  place-items: center;
}

.kpi-icon.neutral {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.kpi-icon.warning {
  background: var(--warning-soft);
  color: var(--warning);
}

.kpi-icon.success {
  background: var(--success-soft);
  color: var(--success);
}

.kpi-icon.accent {
  background: var(--accent-soft);
  color: var(--accent);
}

.kpi-num {
  font-size: 28px;
  font-weight: 700;
  letter-spacing: -0.03em;
  color: var(--text-primary);
  line-height: 1;
}

.bento-lower-grid {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 16px;
  align-items: stretch;
}

.focus-card,
.rhythm-card {
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.section-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
}

.focus-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.focus-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
  cursor: pointer;
  transition: all var(--t-fast) var(--ease-out);
}

.focus-row:hover {
  background: var(--bg-surface-hover);
  border-color: var(--border-default);
}

.focus-name {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.focus-time {
  font-size: 11.5px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.row-action {
  opacity: 0;
  transition: opacity var(--t-fast) ease;
}

.focus-row:hover .row-action {
  opacity: 1;
}

.empty-focus {
  flex: 1;
  padding: 44px 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--text-muted);
}

.empty-icon {
  color: var(--success);
  opacity: 0.8;
}

.empty-title {
  font-size: 13.5px;
  font-weight: 500;
}

.skeleton-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.skeleton-row {
  height: 48px;
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
  opacity: 0.65;
}

.bar-chart {
  flex: 1;
  min-height: 186px;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 8px;
  align-items: end;
  padding-top: 10px;
}

.bar-col {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.bar-count {
  font-size: 11px;
  color: var(--text-muted);
  height: 14px;
}

.bar-track {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.bar-fill {
  width: 24px;
  border-radius: 7px;
  background: var(--accent-soft-hover);
  overflow: hidden;
  display: flex;
  align-items: flex-end;
  transition: height 420ms var(--ease-out);
}

.bar-fill.empty {
  background: var(--bg-subtle);
}

.bar-done-inner {
  width: 100%;
  background: var(--accent);
  border-radius: 6px 6px 0 0;
  transition: height 420ms var(--ease-out);
}

.bar-label {
  font-size: 11.5px;
  color: var(--text-secondary);
}

.chart-legend {
  display: flex;
  gap: 12px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.swatch {
  width: 8px;
  height: 8px;
  border-radius: 2px;
  display: inline-block;
}

.swatch.total {
  background: var(--accent-soft-hover);
}

.swatch.done {
  background: var(--accent);
}

@media (max-width: 1024px) {
  .bento-hero-grid,
  .bento-lower-grid {
    grid-template-columns: 1fr;
  }

  .kpi-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
