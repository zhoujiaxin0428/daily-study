<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import {
  Plus,
  Search,
  ArrowUpDown,
  LayoutList,
  Table2,
  Trash2,
  Pencil,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Inbox,
  X,
} from 'lucide-vue-next'
import TaskCheckbox from '@/components/common/TaskCheckbox.vue'
import TaskEditDrawer from '@/components/tasks/TaskEditDrawer.vue'
import { useTaskStore } from '@/stores/tasks'
import { useToastStore } from '@/stores/toast'
import { formatDateTime } from '@/utils/date'
import { ApiError, type Task, type TaskSortField } from '@/types/api'

const tasks = useTaskStore()
const toast = useToastStore()

const newTaskName = ref('')
const creating = ref(false)
const viewMode = ref<'list' | 'table'>('list')
const editingTask = ref<Task | null>(null)
const pendingDeleteId = ref<number | null>(null)

let searchTimer: number | null = null

const pageNumbers = computed(() => {
  const totalPages = Math.max(1, tasks.pageData.pages)
  const current = tasks.pageData.current
  const list: number[] = []
  const start = Math.max(1, current - 2)
  const end = Math.min(totalPages, start + 4)
  for (let i = start; i <= end; i++) list.push(i)
  return list
})

async function loadPage() {
  try {
    await tasks.fetchPage()
  } catch (err) {
    if (err instanceof ApiError && err.status !== 401) {
      toast.error(err.message)
    }
  }
}

watch(
  () => tasks.query.name,
  () => {
    if (searchTimer !== null) window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(() => {
      tasks.query.page = 1
      loadPage()
    }, 240)
  },
)

function setStatusFilter(val: boolean | null) {
  tasks.query.completed = val
  tasks.query.page = 1
  loadPage()
}

function setSortField(field: TaskSortField) {
  tasks.query.sortField = field
  tasks.query.page = 1
  loadPage()
}

function toggleSortOrder() {
  tasks.query.sortOrder = tasks.query.sortOrder === 'desc' ? 'asc' : 'desc'
  tasks.query.page = 1
  loadPage()
}

function setPage(p: number) {
  if (p < 1 || p > tasks.pageData.pages || p === tasks.query.page) return
  tasks.query.page = p
  loadPage()
}

function setPageSize(size: number) {
  tasks.query.pageSize = size
  tasks.query.page = 1
  loadPage()
}

async function handleCreate() {
  const trimmed = newTaskName.value.trim()
  if (!trimmed || creating.value) return
  creating.value = true
  try {
    await tasks.createTask(trimmed)
    newTaskName.value = ''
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

async function handleDelete(task: Task) {
  try {
    await tasks.removeTask(task.id)
    pendingDeleteId.value = null
    toast.success('已删除任务')
  } catch (err) {
    toast.error(err instanceof ApiError ? err.message : '删除失败')
  }
}

onMounted(() => {
  tasks.refreshAll().catch((err) => {
    if (err instanceof ApiError && err.status !== 401) {
      toast.error(err.message)
    }
  })
})
</script>

<template>
  <div class="tasks-page">
    <header class="page-head">
      <div class="title-row">
        <h1 class="page-title">全部任务</h1>
        <span class="count-pill mono">{{ tasks.pageData.total }}</span>
      </div>

      <div class="pill-group" role="group" aria-label="视图切换">
        <button
          type="button"
          class="pill-btn icon-only"
          :class="{ active: viewMode === 'list' }"
          aria-label="清单视图"
          @click="viewMode = 'list'"
        >
          <LayoutList :size="15" />
        </button>
        <button
          type="button"
          class="pill-btn icon-only"
          :class="{ active: viewMode === 'table' }"
          aria-label="表格视图"
          @click="viewMode = 'table'"
        >
          <Table2 :size="15" />
        </button>
      </div>
    </header>

    <!-- Quick Add -->
    <form class="card create-bar" @submit.prevent="handleCreate">
      <Plus :size="17" class="create-plus" />
      <input
        v-model="newTaskName"
        type="text"
        class="create-input"
        placeholder="添加新任务..."
        :disabled="creating"
      />
      <button
        type="submit"
        class="btn btn-primary btn-sm"
        :disabled="!newTaskName.trim() || creating"
      >
        <Loader2 v-if="creating" :size="13" class="spin" />
        <span>添加</span>
      </button>
    </form>

    <!-- Filter & Sort Bar -->
    <section class="toolbar">
      <div class="toolbar-left">
        <div class="pill-group">
          <button
            type="button"
            class="pill-btn"
            :class="{ active: tasks.query.completed === null }"
            @click="setStatusFilter(null)"
          >
            全部
          </button>
          <button
            type="button"
            class="pill-btn"
            :class="{ active: tasks.query.completed === false }"
            @click="setStatusFilter(false)"
          >
            待办中
          </button>
          <button
            type="button"
            class="pill-btn"
            :class="{ active: tasks.query.completed === true }"
            @click="setStatusFilter(true)"
          >
            已完成
          </button>
        </div>

        <div class="search-wrap">
          <Search :size="14" class="search-icon" />
          <input
            v-model="tasks.query.name"
            type="text"
            class="search-input"
            placeholder="搜索任务..."
          />
          <button
            v-if="tasks.query.name"
            type="button"
            class="clear-search"
            aria-label="清空"
            @click="tasks.query.name = ''"
          >
            <X :size="13" />
          </button>
        </div>
      </div>

      <div class="toolbar-right">
        <select
          class="sort-select"
          :value="tasks.query.sortField"
          aria-label="排序方式"
          @change="setSortField(($event.target as HTMLSelectElement).value as TaskSortField)"
        >
          <option value="createTime">创建时间</option>
          <option value="name">名称</option>
        </select>

        <button type="button" class="btn btn-sm btn-secondary" @click="toggleSortOrder">
          <ArrowUpDown :size="13" />
          <span>{{ tasks.query.sortOrder === 'desc' ? '降序' : '升序' }}</span>
        </button>
      </div>
    </section>

    <!-- Task List / Table -->
    <section class="card list-surface">
      <div v-if="tasks.loadingPage && tasks.pageData.records.length === 0" class="loading-box">
        <Loader2 :size="18" class="spin" />
      </div>

      <div v-else-if="tasks.pageData.records.length === 0" class="empty-state">
        <Inbox :size="28" class="empty-ico" />
        <span>暂无任务</span>
      </div>

      <div v-else-if="viewMode === 'list'" class="task-list">
        <div
          v-for="task in tasks.pageData.records"
          :key="task.id"
          class="task-row"
          :class="{ completed: task.completed }"
          @click="editingTask = task"
        >
          <TaskCheckbox
            :checked="task.completed"
            :loading="tasks.mutatingIds.has(task.id)"
            @toggle="handleToggle(task)"
          />

          <span class="task-name">{{ task.name }}</span>

          <div class="task-right" @click.stop>
            <span class="meta-time mono">{{ formatDateTime(task.createTime) }}</span>

            <button
              type="button"
              class="icon-btn hover-show"
              aria-label="编辑"
              @click="editingTask = task"
            >
              <Pencil :size="14" />
            </button>

            <template v-if="pendingDeleteId === task.id">
              <button
                type="button"
                class="btn btn-sm btn-danger-soft"
                @click="handleDelete(task)"
              >
                确认删除
              </button>
              <button
                type="button"
                class="btn btn-sm btn-ghost"
                @click="pendingDeleteId = null"
              >
                取消
              </button>
            </template>
            <button
              v-else
              type="button"
              class="icon-btn hover-show delete-hover"
              aria-label="删除"
              @click="pendingDeleteId = task.id"
            >
              <Trash2 :size="14" />
            </button>
          </div>
        </div>
      </div>

      <div v-else class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 52px">状态</th>
              <th>任务</th>
              <th style="width: 170px">创建时间</th>
              <th style="width: 116px; text-align: right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="task in tasks.pageData.records"
              :key="task.id"
              :class="{ completed: task.completed }"
              @click="editingTask = task"
            >
              <td @click.stop>
                <TaskCheckbox
                  :checked="task.completed"
                  :loading="tasks.mutatingIds.has(task.id)"
                  @toggle="handleToggle(task)"
                />
              </td>
              <td class="table-name-cell">{{ task.name }}</td>
              <td class="mono muted">{{ formatDateTime(task.createTime) }}</td>
              <td class="table-actions" @click.stop>
                <button
                  type="button"
                  class="icon-btn"
                  aria-label="编辑"
                  @click="editingTask = task"
                >
                  <Pencil :size="14" />
                </button>
                <button
                  v-if="pendingDeleteId === task.id"
                  type="button"
                  class="btn btn-sm btn-danger-soft"
                  @click="handleDelete(task)"
                >
                  确认
                </button>
                <button
                  v-else
                  type="button"
                  class="icon-btn delete-hover"
                  aria-label="删除"
                  @click="pendingDeleteId = task.id"
                >
                  <Trash2 :size="14" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <footer v-if="tasks.pageData.total > 0" class="pagination-bar">
        <span class="page-summary mono">
          {{ tasks.pageData.current }} / {{ Math.max(1, tasks.pageData.pages) }} 页 · 共
          {{ tasks.pageData.total }} 项
        </span>

        <div class="page-controls">
          <select
            class="size-select mono"
            :value="tasks.query.pageSize"
            aria-label="每页数量"
            @change="setPageSize(Number(($event.target as HTMLSelectElement).value))"
          >
            <option :value="10">10 / 页</option>
            <option :value="20">20 / 页</option>
            <option :value="50">50 / 页</option>
          </select>

          <div class="page-buttons">
            <button
              type="button"
              class="page-btn"
              :disabled="tasks.pageData.current <= 1"
              aria-label="上一页"
              @click="setPage(tasks.pageData.current - 1)"
            >
              <ChevronLeft :size="15" />
            </button>
            <button
              v-for="p in pageNumbers"
              :key="p"
              type="button"
              class="page-btn mono"
              :class="{ active: p === tasks.pageData.current }"
              @click="setPage(p)"
            >
              {{ p }}
            </button>
            <button
              type="button"
              class="page-btn"
              :disabled="tasks.pageData.current >= tasks.pageData.pages"
              aria-label="下一页"
              @click="setPage(tasks.pageData.current + 1)"
            >
              <ChevronRight :size="15" />
            </button>
          </div>
        </div>
      </footer>
    </section>

    <TaskEditDrawer :task="editingTask" @close="editingTask = null" />
  </div>
</template>

<style scoped>
.tasks-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}

.title-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.page-title {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.025em;
}

.count-pill {
  padding: 2px 9px;
  border-radius: var(--radius-pill);
  background: var(--bg-subtle);
  font-size: 12px;
  color: var(--text-secondary);
}

.pill-group {
  display: inline-flex;
  align-items: center;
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
  transition: all var(--t-fast) var(--ease-out);
}

.pill-btn.icon-only {
  width: 32px;
  padding: 0;
  justify-content: center;
}

.pill-btn:hover {
  color: var(--text-primary);
}

.pill-btn.active {
  background: var(--bg-surface);
  color: var(--text-primary);
  font-weight: 600;
  box-shadow: var(--shadow-xs);
}

.create-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 9px 7px 16px;
  transition: border-color var(--t-fast) ease, box-shadow var(--t-fast) ease;
}

.create-bar:focus-within {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-ring);
}

.create-plus {
  color: var(--accent);
  flex-shrink: 0;
}

.create-input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  font-size: 14px;
  color: var(--text-primary);
  outline: none;
}

.create-input::placeholder {
  color: var(--text-muted);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.search-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 11px;
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  height: 36px;
  width: 220px;
  padding: 0 28px 0 32px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  font-size: 13px;
  color: var(--text-primary);
  transition: all var(--t-fast) ease;
}

.search-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-ring);
}

.clear-search {
  position: absolute;
  right: 7px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: var(--text-muted);
}

.clear-search:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.sort-select,
.size-select {
  height: 30px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid var(--border-default);
  background: var(--bg-surface);
  font-size: 12.5px;
  color: var(--text-primary);
  cursor: pointer;
}

.list-surface {
  overflow: hidden;
}

.loading-box,
.empty-state {
  padding: 64px 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: var(--text-muted);
  font-size: 13.5px;
}

.empty-ico {
  opacity: 0.65;
}

.task-list {
  display: flex;
  flex-direction: column;
}

.task-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border-bottom: 1px solid var(--border-subtle);
  cursor: pointer;
  transition: background-color var(--t-fast) ease;
}

.task-row:last-child {
  border-bottom: none;
}

.task-row:hover {
  background: var(--bg-surface-hover);
}

.task-name {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
  line-height: 1.45;
  word-break: break-word;
  transition: color 180ms ease;
}

.task-row.completed .task-name {
  text-decoration: line-through;
  color: var(--text-muted);
}

.task-right {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.meta-time {
  font-size: 12px;
  color: var(--text-muted);
  margin-right: 4px;
}

.hover-show {
  opacity: 0;
  transition: opacity var(--t-fast) ease;
}

.task-row:hover .hover-show {
  opacity: 1;
}

.delete-hover:hover {
  color: var(--danger);
  background: var(--danger-soft);
}

.table-wrap {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}

.data-table th {
  text-align: left;
  padding: 11px 16px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--bg-canvas);
  border-bottom: 1px solid var(--border-subtle);
}

.data-table td {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-subtle);
  vertical-align: middle;
}

.data-table tbody tr {
  cursor: pointer;
  transition: background-color var(--t-fast) ease;
}

.data-table tbody tr:hover {
  background: var(--bg-surface-hover);
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

.table-name-cell {
  font-weight: 500;
  color: var(--text-primary);
}

.data-table tr.completed .table-name-cell {
  text-decoration: line-through;
  color: var(--text-muted);
}

.muted {
  color: var(--text-muted);
  font-size: 12.5px;
}

.table-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 4px;
}

.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 11px 18px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.page-summary {
  font-size: 12px;
  color: var(--text-muted);
}

.page-controls {
  display: flex;
  align-items: center;
  gap: 10px;
}

.page-buttons {
  display: flex;
  align-items: center;
  gap: 4px;
}

.page-btn {
  min-width: 30px;
  height: 30px;
  padding: 0 7px;
  border-radius: 7px;
  border: 1px solid var(--border-subtle);
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 12.5px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all var(--t-fast) ease;
}

.page-btn:hover:not(:disabled) {
  border-color: var(--border-default);
  color: var(--text-primary);
}

.page-btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
  font-weight: 600;
}

@media (max-width: 680px) {
  .search-input {
    width: 100%;
  }

  .hover-show {
    opacity: 1;
  }

  .task-row {
    flex-wrap: wrap;
  }

  .task-right {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
