<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LayoutGrid,
  CheckSquare,
  CalendarDays,
  Users,
  Search,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
} from 'lucide-vue-next'
import BrandMark from '@/components/common/BrandMark.vue'
import CommandPalette from '@/components/common/CommandPalette.vue'
import { useAuthStore } from '@/stores/auth'
import { useTaskStore } from '@/stores/tasks'
import { useMembersStore } from '@/stores/members'
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const tasks = useTaskStore()
const members = useMembersStore()
const theme = useThemeStore()
const toast = useToastStore()

const paletteOpen = ref(false)
const mobileMenuOpen = ref(false)

const navItems = computed(() => {
  if (auth.isAdmin) {
    return [
      {
        name: 'admin-overview',
        label: '概览',
        icon: LayoutGrid,
        count: null as number | null,
      },
      {
        name: 'admin-members',
        label: '成员管理',
        icon: Users,
        count: members.totalCount > 0 ? members.totalCount : null,
      },
      {
        name: 'admin-calendar',
        label: '日历',
        icon: CalendarDays,
        count: null as number | null,
      },
    ]
  }

  return [
    {
      name: 'overview',
      label: '概览',
      icon: LayoutGrid,
      count: null as number | null,
    },
    {
      name: 'tasks',
      label: '全部任务',
      icon: CheckSquare,
      count: tasks.totalCount > 0 ? tasks.totalCount : null,
    },
    {
      name: 'calendar',
      label: '日历',
      icon: CalendarDays,
      count: null as number | null,
    },
  ]
})

function navigate(name: string) {
  mobileMenuOpen.value = false
  router.push({ name })
}

function handleLogout() {
  auth.logout()
  tasks.clearState()
  members.clear()
  router.push({ name: 'login' })
  toast.info('已退出登录')
}

function onGlobalKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    paletteOpen.value = !paletteOpen.value
  }
}

onMounted(async () => {
  window.addEventListener('keydown', onGlobalKeydown)
  const synced = await auth.syncRoleIfNeeded()
  if (synced?.role === 'ADMIN') {
    if (synced.members) members.setMembers(synced.members)
    router.replace({ name: 'admin-overview' })
    return
  }
  if (auth.isAdmin) {
    if (members.list.length === 0) {
      members.fetchMembers().catch(() => {})
    }
  } else if (tasks.allTasks.length === 0) {
    tasks.fetchAll().catch(() => {})
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown)
})
</script>

<template>
  <div class="workspace-layout">
    <Transition name="fade">
      <div
        v-if="mobileMenuOpen"
        class="mobile-backdrop"
        @click="mobileMenuOpen = false"
      />
    </Transition>

    <aside class="sidebar" :class="{ open: mobileMenuOpen }">
      <div class="sidebar-top">
        <div class="sidebar-brand-row">
          <BrandMark size="sm" />
          <button
            class="icon-btn mobile-only"
            aria-label="关闭菜单"
            @click="mobileMenuOpen = false"
          >
            <X :size="18" />
          </button>
        </div>

        <button type="button" class="cmd-trigger" @click="paletteOpen = true">
          <span class="cmd-trigger-left">
            <Search :size="14" />
            <span>{{ auth.isAdmin ? '快速跳转' : '搜索或新建' }}</span>
          </span>
          <span class="kbd">⌘K</span>
        </button>

        <nav class="nav-list" aria-label="导航">
          <button
            v-for="item in navItems"
            :key="item.name"
            type="button"
            class="nav-item"
            :class="{ active: route.name === item.name }"
            @click="navigate(item.name)"
          >
            <span class="nav-item-left">
              <component :is="item.icon" :size="16" class="nav-icon" />
              <span>{{ item.label }}</span>
            </span>
            <span v-if="item.count !== null" class="nav-count mono">
              {{ item.count }}
            </span>
          </button>
        </nav>
      </div>

      <div class="sidebar-bottom">
        <button type="button" class="theme-btn" @click="theme.toggle()">
          <Moon v-if="theme.mode === 'light'" :size="14" />
          <Sun v-else :size="14" />
          <span>{{ theme.mode === 'light' ? '深色模式' : '浅色模式' }}</span>
        </button>

        <div class="profile-card">
          <div class="avatar">{{ auth.initials }}</div>
          <div class="profile-info">
            <div class="profile-name">{{ auth.user?.username || '用户' }}</div>
            <div v-if="auth.isAdmin" class="profile-role">管理员</div>
          </div>
          <button
            type="button"
            class="icon-btn logout-btn"
            title="退出登录"
            aria-label="退出登录"
            @click="handleLogout"
          >
            <LogOut :size="15" />
          </button>
        </div>
      </div>
    </aside>

    <div class="workspace-main">
      <header class="topbar">
        <div class="topbar-left">
          <button
            type="button"
            class="icon-btn mobile-only"
            aria-label="打开菜单"
            @click="mobileMenuOpen = true"
          >
            <Menu :size="19" />
          </button>
          <span class="topbar-section">{{ route.meta.section || '概览' }}</span>
        </div>

        <button
          type="button"
          class="btn btn-sm btn-secondary"
          @click="paletteOpen = true"
        >
          <Search :size="13" />
          <span class="kbd">⌘K</span>
        </button>
      </header>

      <main class="content-scroll">
        <div class="content-container">
          <RouterView />
        </div>
      </main>
    </div>

    <CommandPalette :open="paletteOpen" @close="paletteOpen = false" />
  </div>
</template>

<style scoped>
.workspace-layout {
  display: flex;
  min-height: 100vh;
  background: var(--bg-canvas);
}

.sidebar {
  width: 236px;
  flex-shrink: 0;
  height: 100vh;
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 20px 14px 16px;
  background: var(--bg-surface);
  border-right: 1px solid var(--border-subtle);
  z-index: 40;
}

.sidebar-top {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sidebar-brand-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px;
}

.cmd-trigger {
  width: 100%;
  height: 36px;
  padding: 0 10px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  transition: all var(--t-fast) var(--ease-out);
}

.cmd-trigger:hover {
  border-color: var(--border-default);
  color: var(--text-secondary);
}

.cmd-trigger-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.nav-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-item {
  width: 100%;
  height: 37px;
  padding: 0 11px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--text-secondary);
  font-size: 13.5px;
  font-weight: 500;
  transition: all var(--t-fast) var(--ease-out);
}

.nav-item:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.nav-item.active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}

.nav-item-left {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.nav-icon {
  flex-shrink: 0;
}

.nav-count {
  font-size: 11.5px;
  color: var(--text-muted);
}

.sidebar-bottom {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.theme-btn {
  width: 100%;
  height: 34px;
  padding: 0 11px;
  border-radius: var(--radius-sm);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--text-secondary);
  transition: all var(--t-fast) ease;
}

.theme-btn:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.profile-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 8px 8px 10px;
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
}

.avatar {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: linear-gradient(135deg, var(--accent), #e38c56);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.profile-info {
  flex: 1;
  min-width: 0;
}

.profile-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.profile-role {
  font-size: 11px;
  color: var(--text-muted);
  line-height: 1.2;
}

.logout-btn:hover {
  color: var(--danger);
  background: var(--danger-soft);
}

.workspace-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 30;
  height: 56px;
  padding: 0 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--bg-glass);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--border-subtle);
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.topbar-section {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.content-scroll {
  flex: 1;
  padding: 28px 28px 48px;
}

.content-container {
  max-width: 1080px;
  margin: 0 auto;
}

.mobile-only {
  display: none;
}

.mobile-backdrop {
  display: none;
}

@media (max-width: 900px) {
  .mobile-only {
    display: inline-flex;
  }

  .mobile-backdrop {
    display: block;
    position: fixed;
    inset: 0;
    z-index: 45;
    background: var(--bg-overlay);
    backdrop-filter: blur(3px);
  }

  .sidebar {
    position: fixed;
    left: 0;
    top: 0;
    bottom: 0;
    z-index: 50;
    transform: translateX(-100%);
    transition: transform 240ms var(--ease-out);
  }

  .sidebar.open {
    transform: translateX(0);
  }

  .topbar {
    padding: 0 16px;
  }

  .content-scroll {
    padding: 20px 16px 40px;
  }
}
</style>
