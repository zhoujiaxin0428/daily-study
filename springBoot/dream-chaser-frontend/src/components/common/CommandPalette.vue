<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Search,
  LayoutGrid,
  CheckSquare,
  CalendarDays,
  Users,
  Plus,
  Sun,
  Moon,
  LogOut,
  CornerDownLeft,
} from 'lucide-vue-next'
import { useThemeStore } from '@/stores/theme'
import { useTaskStore } from '@/stores/tasks'
import { useMembersStore } from '@/stores/members'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'
import { ApiError } from '@/types/api'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const router = useRouter()
const theme = useThemeStore()
const tasks = useTaskStore()
const members = useMembersStore()
const auth = useAuthStore()
const toast = useToastStore()

const keyword = ref('')
const activeIndex = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)
const creating = ref(false)

interface CommandItem {
  id: string
  label: string
  group: string
  icon: unknown
  run: () => unknown
}

const baseCommands = computed<CommandItem[]>(() => {
  const nav: CommandItem[] = auth.isAdmin
    ? [
        {
          id: 'admin-overview',
          label: '概览',
          group: '视图',
          icon: LayoutGrid,
          run: () => router.push({ name: 'admin-overview' }),
        },
        {
          id: 'admin-members',
          label: '成员管理',
          group: '视图',
          icon: Users,
          run: () => router.push({ name: 'admin-members' }),
        },
        {
          id: 'admin-calendar',
          label: '日历',
          group: '视图',
          icon: CalendarDays,
          run: () => router.push({ name: 'admin-calendar' }),
        },
      ]
    : [
        {
          id: 'nav-overview',
          label: '概览',
          group: '视图',
          icon: LayoutGrid,
          run: () => router.push({ name: 'overview' }),
        },
        {
          id: 'nav-tasks',
          label: '全部任务',
          group: '视图',
          icon: CheckSquare,
          run: () => router.push({ name: 'tasks' }),
        },
        {
          id: 'nav-calendar',
          label: '日历',
          group: '视图',
          icon: CalendarDays,
          run: () => router.push({ name: 'calendar' }),
        },
      ]

  return [
    ...nav,
    {
      id: 'toggle-theme',
      label: theme.mode === 'light' ? '切换深色模式' : '切换浅色模式',
      group: '外观',
      icon: theme.mode === 'light' ? Moon : Sun,
      run: () => theme.toggle(),
    },
    {
      id: 'logout',
      label: '退出登录',
      group: '账号',
      icon: LogOut,
      run: () => {
        auth.logout()
        tasks.clearState()
        members.clear()
        router.push({ name: 'login' })
      },
    },
  ]
})

const filteredCommands = computed<CommandItem[]>(() => {
  const kw = keyword.value.trim()
  const list: CommandItem[] = []

  if (kw && !auth.isAdmin) {
    list.push({
      id: 'quick-create',
      label: `新建任务：${kw}`,
      group: '新建',
      icon: Plus,
      run: async () => {
        if (creating.value) return
        creating.value = true
        try {
          await tasks.createTask(kw)
          toast.success('已添加任务')
        } catch (err) {
          toast.error(err instanceof ApiError ? err.message : '创建失败')
        } finally {
          creating.value = false
        }
      },
    })
  }

  const lower = kw.toLowerCase()
  const matched = lower
    ? baseCommands.value.filter((c) => c.label.toLowerCase().includes(lower))
    : baseCommands.value

  return [...list, ...matched]
})

watch(
  () => props.open,
  async (val) => {
    if (val) {
      keyword.value = ''
      activeIndex.value = 0
      await nextTick()
      inputEl.value?.focus()
    }
  },
)

watch(filteredCommands, () => {
  activeIndex.value = 0
})

async function execute(item: CommandItem) {
  emit('close')
  await item.run()
}

function handleKeydown(e: KeyboardEvent) {
  if (!props.open) return
  if (e.key === 'Escape') {
    e.preventDefault()
    emit('close')
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    activeIndex.value = (activeIndex.value + 1) % Math.max(1, filteredCommands.value.length)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    activeIndex.value =
      (activeIndex.value - 1 + Math.max(1, filteredCommands.value.length)) %
      Math.max(1, filteredCommands.value.length)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const item = filteredCommands.value[activeIndex.value]
    if (item) execute(item)
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="palette-backdrop" @click.self="$emit('close')">
        <div class="palette-dialog" role="dialog" aria-modal="true" aria-label="快捷命令">
          <div class="palette-search">
            <Search :size="16" class="palette-search-icon" />
            <input
              ref="inputEl"
              v-model="keyword"
              type="text"
              class="palette-input"
              :placeholder="auth.isAdmin ? '搜索指令...' : '搜索指令或直接输入新任务...'"
            />
            <span class="kbd">ESC</span>
          </div>

          <div class="palette-list">
            <button
              v-for="(item, idx) in filteredCommands"
              :key="item.id"
              type="button"
              class="palette-item"
              :class="{ active: idx === activeIndex }"
              @mouseenter="activeIndex = idx"
              @click="execute(item)"
            >
              <span class="palette-item-left">
                <span class="palette-item-icon">
                  <component :is="item.icon" :size="15" />
                </span>
                <span class="palette-item-label">{{ item.label }}</span>
              </span>
              <span class="palette-item-group">{{ item.group }}</span>
            </button>

            <div v-if="filteredCommands.length === 0" class="palette-empty">无匹配项</div>
          </div>

          <div class="palette-footer">
            <span><kbd class="kbd">↑</kbd> <kbd class="kbd">↓</kbd></span>
            <span><kbd class="kbd"><CornerDownLeft :size="11" /></kbd></span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.palette-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9000;
  background: var(--bg-overlay);
  backdrop-filter: blur(6px);
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 13vh 16px 24px;
}

.palette-dialog {
  width: 100%;
  max-width: 520px;
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}

.palette-search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--border-subtle);
}

.palette-search-icon {
  color: var(--text-muted);
  flex-shrink: 0;
}

.palette-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 14.5px;
  color: var(--text-primary);
  outline: none;
}

.palette-input::placeholder {
  color: var(--text-muted);
}

.palette-list {
  max-height: 320px;
  overflow-y: auto;
  padding: 6px;
}

.palette-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 11px;
  border-radius: var(--radius-sm);
  text-align: left;
  transition: background-color 110ms ease;
}

.palette-item.active {
  background: var(--bg-subtle);
}

.palette-item-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.palette-item-icon {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  display: grid;
  place-items: center;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.palette-item.active .palette-item-icon {
  color: var(--accent);
  border-color: var(--accent-soft-hover);
  background: var(--accent-soft);
}

.palette-item-label {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.palette-item-group {
  font-size: 11px;
  color: var(--text-muted);
  flex-shrink: 0;
}

.palette-empty {
  padding: 24px;
  text-align: center;
  color: var(--text-muted);
  font-size: 13px;
}

.palette-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  padding: 8px 14px;
  border-top: 1px solid var(--border-subtle);
  background: var(--bg-canvas);
}

.palette-footer span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
</style>
