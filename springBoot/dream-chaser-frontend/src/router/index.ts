import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/AuthView.vue'),
      meta: { guestOnly: true, mode: 'login', title: '登录 · DreamChaser' },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/AuthView.vue'),
      meta: { guestOnly: true, mode: 'register', title: '注册 · DreamChaser' },
    },
    {
      path: '/',
      component: () => import('@/components/layout/WorkspaceShell.vue'),
      meta: { requiresAuth: true },
      children: [
        // User workspace routes
        {
          path: '',
          name: 'overview',
          component: () => import('@/views/OverviewView.vue'),
          meta: { title: '概览 · DreamChaser', section: '概览', role: 'USER' },
        },
        {
          path: 'tasks',
          name: 'tasks',
          component: () => import('@/views/TasksView.vue'),
          meta: { title: '全部任务 · DreamChaser', section: '全部任务', role: 'USER' },
        },
        {
          path: 'calendar',
          name: 'calendar',
          component: () => import('@/views/CalendarView.vue'),
          meta: { title: '日历 · DreamChaser', section: '日历', role: 'USER' },
        },

        // Admin workspace routes (unified visual theme, content separated by role)
        {
          path: 'admin',
          name: 'admin-overview',
          component: () => import('@/views/admin/AdminOverviewView.vue'),
          meta: { title: '概览 · DreamChaser', section: '概览', role: 'ADMIN' },
        },
        {
          path: 'admin/members',
          name: 'admin-members',
          component: () => import('@/views/admin/AdminMembersView.vue'),
          meta: { title: '成员管理 · DreamChaser', section: '成员管理', role: 'ADMIN' },
        },
        {
          path: 'admin/calendar',
          name: 'admin-calendar',
          component: () => import('@/views/admin/AdminCalendarView.vue'),
          meta: { title: '日历 · DreamChaser', section: '日历', role: 'ADMIN' },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login' }
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    return auth.isAdmin ? { name: 'admin-overview' } : { name: 'overview' }
  }

  if (auth.isAuthenticated) {
    const requiredRole = to.meta.role as 'ADMIN' | 'USER' | undefined
    if (requiredRole === 'ADMIN' && !auth.isAdmin) {
      return { name: 'overview' }
    }
    if (requiredRole === 'USER' && auth.isAdmin) {
      return { name: 'admin-overview' }
    }
  }

  return true
})

router.afterEach((to) => {
  if (typeof to.meta.title === 'string') {
    document.title = to.meta.title
  }
})

export default router
