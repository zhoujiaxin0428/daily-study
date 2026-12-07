<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { X, Trash2, RefreshCw, AlertTriangle, Clock, Loader2 } from 'lucide-vue-next'
import { useTaskStore } from '@/stores/tasks'
import { useToastStore } from '@/stores/toast'
import { formatDateTime } from '@/utils/date'
import { ApiError, type Task } from '@/types/api'

const props = defineProps<{
  task: Task | null
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'updated'): void
}>()

const tasks = useTaskStore()
const toast = useToastStore()

const name = ref('')
const completed = ref(false)
const saving = ref(false)
const deleting = ref(false)
const confirmDelete = ref(false)
const hasConflict = ref(false)

const isOpen = computed(() => props.task !== null)

watch(
  () => props.task,
  (t) => {
    if (!t) return
    name.value = t.name
    completed.value = t.completed
    confirmDelete.value = false
    hasConflict.value = false
  },
  { immediate: true },
)

async function handleSave(force = false) {
  if (!props.task) return
  const trimmed = name.value.trim()
  if (!trimmed) {
    toast.warning('任务名称不能为空')
    return
  }

  saving.value = true
  hasConflict.value = false

  try {
    await tasks.saveTask(
      props.task.id,
      {
        name: trimmed,
        completed: completed.value,
        version: props.task.version,
      },
      force,
    )
    toast.success('已保存修改')
    emit('updated')
    emit('close')
  } catch (err) {
    const msg = err instanceof ApiError ? err.message : '保存失败'
    if (msg.includes('版本') || msg.includes('过期')) {
      hasConflict.value = true
    } else {
      toast.error(msg)
    }
  } finally {
    saving.value = false
  }
}

async function handleRefreshLatest() {
  if (!props.task) return
  await tasks.refreshAll()
  const fresh = tasks.allTasks.find((t) => t.id === props.task?.id)
  if (fresh) {
    name.value = fresh.name
    completed.value = fresh.completed
    hasConflict.value = false
    toast.info('已更新为最新内容')
  } else {
    toast.warning('该任务已被删除')
    emit('close')
  }
}

async function handleDelete() {
  if (!props.task) return
  deleting.value = true
  try {
    await tasks.removeTask(props.task.id)
    toast.success('已删除任务')
    emit('updated')
    emit('close')
  } catch (err) {
    toast.error(err instanceof ApiError ? err.message : '删除失败')
  } finally {
    deleting.value = false
    confirmDelete.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="isOpen" class="drawer-backdrop" @click.self="$emit('close')">
        <Transition name="slide-over" appear>
          <aside
            v-if="task"
            class="drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-label="编辑任务"
          >
            <header class="drawer-header">
              <h2 class="drawer-title">编辑任务</h2>
              <button class="icon-btn" aria-label="关闭" @click="$emit('close')">
                <X :size="18" />
              </button>
            </header>

            <div class="drawer-body">
              <div class="field-group">
                <label class="field-label" for="edit-task-name">内容</label>
                <textarea
                  id="edit-task-name"
                  v-model="name"
                  rows="4"
                  class="textarea-field"
                  placeholder="输入任务内容..."
                />
              </div>

              <div class="status-row">
                <span class="field-label">已完成</span>
                <button
                  type="button"
                  class="switch"
                  :class="{ on: completed }"
                  role="switch"
                  :aria-checked="completed"
                  @click="completed = !completed"
                >
                  <span class="switch-thumb" />
                </button>
              </div>

              <div class="created-row">
                <Clock :size="13" />
                <span>创建于</span>
                <span class="mono">{{ formatDateTime(task.createTime) }}</span>
              </div>

              <div v-if="hasConflict" class="conflict-alert">
                <div class="conflict-head">
                  <AlertTriangle :size="15" />
                  <span>该任务已在其他位置更新</span>
                </div>
                <div class="conflict-actions">
                  <button
                    type="button"
                    class="btn btn-sm btn-secondary"
                    @click="handleRefreshLatest"
                  >
                    <RefreshCw :size="13" />
                    刷新内容
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-primary"
                    @click="handleSave(true)"
                  >
                    覆盖保存
                  </button>
                </div>
              </div>
            </div>

            <footer class="drawer-footer">
              <div class="footer-left">
                <button
                  v-if="!confirmDelete"
                  type="button"
                  class="btn btn-ghost danger-link"
                  @click="confirmDelete = true"
                >
                  <Trash2 :size="15" />
                  删除
                </button>
                <div v-else class="confirm-delete-row">
                  <button
                    type="button"
                    class="btn btn-sm btn-danger-soft"
                    :disabled="deleting"
                    @click="handleDelete"
                  >
                    <Loader2 v-if="deleting" :size="13" class="spin" />
                    确认删除
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-ghost"
                    @click="confirmDelete = false"
                  >
                    取消
                  </button>
                </div>
              </div>

              <div class="footer-right">
                <button type="button" class="btn btn-secondary" @click="$emit('close')">取消</button>
                <button
                  type="button"
                  class="btn btn-primary"
                  :disabled="saving"
                  @click="handleSave(false)"
                >
                  <Loader2 v-if="saving" :size="14" class="spin" />
                  {{ saving ? '保存中' : '保存' }}
                </button>
              </div>
            </footer>
          </aside>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 8000;
  background: var(--bg-overlay);
  backdrop-filter: blur(4px);
  display: flex;
  justify-content: flex-end;
}

.drawer-panel {
  width: 100%;
  max-width: 420px;
  height: 100%;
  background: var(--bg-surface);
  border-left: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
}

.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  border-bottom: 1px solid var(--border-subtle);
}

.drawer-title {
  font-size: 16px;
  font-weight: 600;
}

.drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.field-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.textarea-field {
  width: 100%;
  padding: 12px 13px;
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
  border: 1px solid transparent;
  color: var(--text-primary);
  resize: vertical;
  min-height: 104px;
  line-height: 1.6;
  transition: all var(--t-fast) var(--ease-out);
}

.textarea-field:focus {
  outline: none;
  background: var(--bg-surface);
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-ring);
}

.status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 15px;
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
}

.switch {
  width: 42px;
  height: 24px;
  border-radius: 999px;
  background: var(--border-default);
  position: relative;
  transition: background-color 180ms var(--ease-out);
}

.switch.on {
  background: var(--success);
}

.switch-thumb {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  transition: transform 180ms var(--ease-out);
}

.switch.on .switch-thumb {
  transform: translateX(18px);
}

.created-row {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.conflict-alert {
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--warning-soft);
  border: 1px solid rgba(198, 127, 40, 0.24);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.conflict-head {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 600;
  color: var(--warning);
}

.conflict-actions {
  display: flex;
  gap: 8px;
}

.drawer-footer {
  padding: 15px 22px;
  border-top: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--bg-canvas);
}

.footer-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.danger-link {
  color: var(--danger);
}

.danger-link:hover {
  background: var(--danger-soft);
  color: var(--danger);
}

.confirm-delete-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>
