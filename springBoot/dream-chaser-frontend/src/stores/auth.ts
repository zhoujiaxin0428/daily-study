import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi, memberApi } from '@/api/endpoints'
import { TOKEN_KEY } from '@/api/http'
import { isTokenActive } from '@/utils/token'
import type { LoginRequest, MemberUser, RegisterRequest, UserRole } from '@/types/api'

const USER_KEY = 'dc_member_user'

export interface SessionUser {
  id: number
  username: string
  role: UserRole
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(loadInitialToken())
  const needsRoleSync = ref(false)
  const user = ref<SessionUser | null>(token.value ? loadSavedUser() : null)

  function loadInitialToken(): string | null {
    const saved = localStorage.getItem(TOKEN_KEY)
    if (!isTokenActive(saved)) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      return null
    }
    return saved
  }

  function loadSavedUser(): SessionUser | null {
    try {
      const raw = localStorage.getItem(USER_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SessionUser>
        if (parsed.id && parsed.username) {
          if (parsed.role !== 'ADMIN' && parsed.role !== 'USER') {
            needsRoleSync.value = true
          }
          return {
            id: parsed.id,
            username: parsed.username,
            role: parsed.role === 'ADMIN' ? 'ADMIN' : 'USER',
          }
        }
      }
    } catch {
      // ignore
    }
    return null
  }

  const isAuthenticated = computed(() => isTokenActive(token.value))
  const isAdmin = computed(() => user.value?.role === 'ADMIN')

  const initials = computed(() => {
    const name = user.value?.username?.trim() || 'DC'
    return name.slice(0, 2).toUpperCase()
  })

  function saveSession(nextToken: string, nextUser: SessionUser) {
    token.value = nextToken
    user.value = nextUser
    localStorage.setItem(TOKEN_KEY, nextToken)
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser))
  }

  function clearSession() {
    token.value = null
    user.value = null
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  async function login(payload: LoginRequest): Promise<{ role: UserRole; members?: MemberUser[] }> {
    const data = await authApi.login(payload)
    // Temporarily store token to check account role cleanly
    localStorage.setItem(TOKEN_KEY, data.token)
    let role: UserRole = 'USER'
    let members: MemberUser[] | undefined
    try {
      members = await memberApi.getAll()
      role = 'ADMIN'
    } catch {
      role = 'USER'
    }
    saveSession(data.token, { id: data.id, username: data.username, role })
    return { role, members }
  }

  async function register(payload: RegisterRequest) {
    await authApi.register(payload)
    return login(payload)
  }

  async function syncRoleIfNeeded(): Promise<{ role: UserRole; members?: MemberUser[] } | null> {
    if (!needsRoleSync.value || !user.value || !token.value) return null
    needsRoleSync.value = false
    let role: UserRole = 'USER'
    let members: MemberUser[] | undefined
    try {
      members = await memberApi.getAll()
      role = 'ADMIN'
    } catch {
      role = 'USER'
    }
    saveSession(token.value, { ...user.value, role })
    return { role, members }
  }

  function logout() {
    clearSession()
  }

  return {
    token,
    user,
    isAuthenticated,
    isAdmin,
    initials,
    login,
    register,
    syncRoleIfNeeded,
    logout,
    clearSession,
  }
})
