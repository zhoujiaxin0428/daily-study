<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Eye, EyeOff, ArrowRight, Check, Sun, Moon, Loader2, AlertCircle } from 'lucide-vue-next'
import BrandMark from '@/components/common/BrandMark.vue'
import { useAuthStore } from '@/stores/auth'
import { useMembersStore } from '@/stores/members'
import { useThemeStore } from '@/stores/theme'
import { useToastStore } from '@/stores/toast'
import { ApiError } from '@/types/api'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const members = useMembersStore()
const theme = useThemeStore()
const toast = useToastStore()

const mode = ref<'login' | 'register'>(route.meta.mode === 'register' ? 'register' : 'login')
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const showPassword = ref(false)
const submitting = ref(false)
const errorMessage = ref('')

const previewItems = ref([
  { id: 1, title: '整理本周核心计划', done: true },
  { id: 2, title: '完成下午的深度专注时段', done: false },
  { id: 3, title: '晚间复盘与明日清单', done: false },
])

watch(
  () => route.meta.mode,
  (nextMode) => {
    mode.value = nextMode === 'register' ? 'register' : 'login'
    errorMessage.value = ''
  },
)

function switchMode(next: 'login' | 'register') {
  mode.value = next
  errorMessage.value = ''
  confirmPassword.value = ''
  router.replace({ name: next })
}

async function handleSubmit() {
  errorMessage.value = ''
  const trimmedUser = username.value.trim()

  if (!trimmedUser) {
    errorMessage.value = '请输入用户名'
    return
  }
  if (!password.value) {
    errorMessage.value = '请输入密码'
    return
  }

  if (mode.value === 'register') {
    if (trimmedUser.length < 3 || trimmedUser.length > 20) {
      errorMessage.value = '用户名长度需为 3 至 20 位'
      return
    }
    if (password.value.length < 6 || password.value.length > 20) {
      errorMessage.value = '密码长度需为 6 至 20 位'
      return
    }
    if (password.value !== confirmPassword.value) {
      errorMessage.value = '两次输入的密码不一致'
      return
    }
  }

  submitting.value = true
  try {
    if (mode.value === 'register') {
      const result = await auth.register({ username: trimmedUser, password: password.value })
      if (result.members) members.setMembers(result.members)
      toast.success('欢迎加入 DreamChaser')
      router.push({ name: result.role === 'ADMIN' ? 'admin-overview' : 'overview' })
    } else {
      const result = await auth.login({ username: trimmedUser, password: password.value })
      if (result.members) members.setMembers(result.members)
      router.push({ name: result.role === 'ADMIN' ? 'admin-overview' : 'overview' })
    }
  } catch (err) {
    errorMessage.value = err instanceof ApiError ? err.message : '操作失败，请稍后重试'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <!-- Left Visual Editorial Pane -->
    <section class="editorial-pane">
      <div class="editorial-bg" aria-hidden="true" />

      <div class="editorial-inner">
        <BrandMark size="md" />

        <div class="editorial-hero">
          <h1 class="hero-title">
            把想法，<br />
            变成今天可触达的行动。
          </h1>

          <div class="showcase-card">
            <div class="showcase-list">
              <button
                v-for="item in previewItems"
                :key="item.id"
                type="button"
                class="showcase-row"
                :class="{ done: item.done }"
                @click="item.done = !item.done"
              >
                <span class="mini-check" :class="{ checked: item.done }">
                  <Check v-if="item.done" :size="11" :stroke-width="2.6" />
                </span>
                <span class="showcase-title">{{ item.title }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="editorial-foot">DreamChaser</div>
      </div>
    </section>

    <!-- Right Auth Form Pane -->
    <section class="form-pane">
      <div class="form-topbar">
        <div class="mobile-brand">
          <BrandMark size="sm" />
        </div>
        <button
          type="button"
          class="icon-btn theme-toggle"
          :aria-label="theme.mode === 'light' ? '深色模式' : '浅色模式'"
          @click="theme.toggle()"
        >
          <Moon v-if="theme.mode === 'light'" :size="16" />
          <Sun v-else :size="16" />
        </button>
      </div>

      <div class="form-container">
        <h2 class="form-title">
          {{ mode === 'login' ? '登录' : '创建账号' }}
        </h2>

        <div class="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'login'"
            class="segment-btn"
            :class="{ active: mode === 'login' }"
            @click="switchMode('login')"
          >
            登录
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'register'"
            class="segment-btn"
            :class="{ active: mode === 'register' }"
            @click="switchMode('register')"
          >
            注册
          </button>
        </div>

        <div v-if="errorMessage" class="error-banner" role="alert">
          <AlertCircle :size="15" />
          <span>{{ errorMessage }}</span>
        </div>

        <form class="auth-form" @submit.prevent="handleSubmit">
          <div class="input-group">
            <label for="auth-username" class="input-label">用户名</label>
            <input
              id="auth-username"
              v-model="username"
              type="text"
              class="input-field"
              autocomplete="username"
              :placeholder="mode === 'register' ? '3-20 位字符' : '输入用户名'"
            />
          </div>

          <div class="input-group">
            <label for="auth-password" class="input-label">密码</label>
            <div class="password-wrap">
              <input
                id="auth-password"
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                class="input-field password-input"
                :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
                :placeholder="mode === 'register' ? '6-20 位字符' : '输入密码'"
              />
              <button
                type="button"
                class="eye-btn"
                :aria-label="showPassword ? '隐藏密码' : '显示密码'"
                @click="showPassword = !showPassword"
              >
                <EyeOff v-if="showPassword" :size="16" />
                <Eye v-else :size="16" />
              </button>
            </div>
          </div>

          <div v-if="mode === 'register'" class="input-group">
            <label for="auth-confirm" class="input-label">确认密码</label>
            <input
              id="auth-confirm"
              v-model="confirmPassword"
              :type="showPassword ? 'text' : 'password'"
              class="input-field"
              autocomplete="new-password"
              placeholder="再次输入密码"
            />
          </div>

          <button type="submit" class="btn btn-primary btn-lg submit-btn" :disabled="submitting">
            <Loader2 v-if="submitting" :size="16" class="spin" />
            <span>{{ mode === 'login' ? '继续' : '注册并进入' }}</span>
            <ArrowRight v-if="!submitting" :size="16" />
          </button>
        </form>
      </div>

      <div class="spacer" />
    </section>
  </div>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1.05fr 0.95fr;
  background: var(--bg-canvas);
}

.editorial-pane {
  position: relative;
  overflow: hidden;
  padding: 40px 52px;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--border-subtle);
  background: var(--bg-surface);
}

.editorial-bg {
  position: absolute;
  inset: 0;
  background-image:
    radial-gradient(620px circle at 16% 22%, var(--accent-soft), transparent 62%),
    radial-gradient(480px circle at 84% 82%, var(--info-soft), transparent 60%),
    radial-gradient(var(--border-default) 1px, transparent 1px);
  background-size: auto, auto, 26px 26px;
  opacity: 0.85;
  pointer-events: none;
}

.editorial-inner {
  position: relative;
  z-index: 1;
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  max-width: 500px;
  margin: 0 auto;
  width: 100%;
  gap: 32px;
}

.editorial-hero {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.hero-title {
  font-size: clamp(28px, 3vw, 38px);
  font-weight: 700;
  line-height: 1.28;
  letter-spacing: -0.03em;
  color: var(--text-primary);
}

.showcase-card {
  border-radius: var(--radius-lg);
  background: var(--bg-canvas);
  border: 1px solid var(--border-default);
  box-shadow: var(--shadow-md);
  padding: 10px;
}

.showcase-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.showcase-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  text-align: left;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  transition: all var(--t-fast) var(--ease-out);
}

.showcase-row:hover {
  border-color: var(--border-default);
  transform: translateY(-1px);
}

.showcase-row.done .showcase-title {
  text-decoration: line-through;
  color: var(--text-muted);
}

.mini-check {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 1.6px solid var(--border-strong);
  display: grid;
  place-items: center;
  flex-shrink: 0;
  color: #ffffff;
  transition: all 180ms ease;
}

.mini-check.checked {
  background: var(--success);
  border-color: var(--success);
}

.showcase-title {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-primary);
}

.editorial-foot {
  font-size: 12px;
  color: var(--text-muted);
  letter-spacing: 0.02em;
}

.form-pane {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 28px 36px;
}

.form-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.mobile-brand {
  display: none;
}

.theme-toggle {
  margin-left: auto;
}

.form-container {
  width: 100%;
  max-width: 380px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-title {
  font-size: 24px;
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--text-primary);
}

.segmented {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 4px;
  border-radius: var(--radius-md);
  background: var(--bg-subtle);
  gap: 4px;
}

.segment-btn {
  height: 36px;
  border-radius: 9px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text-secondary);
  transition: all var(--t-fast) var(--ease-out);
}

.segment-btn.active {
  background: var(--bg-surface);
  color: var(--text-primary);
  font-weight: 600;
  box-shadow: var(--shadow-xs);
}

.error-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 13px;
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.input-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.password-wrap {
  position: relative;
}

.password-input {
  padding-right: 42px;
}

.eye-btn {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  width: 30px;
  height: 30px;
  border-radius: 7px;
  display: grid;
  place-items: center;
  color: var(--text-muted);
}

.eye-btn:hover {
  color: var(--text-primary);
  background: var(--bg-subtle-hover);
}

.submit-btn {
  width: 100%;
  margin-top: 6px;
}

.spacer {
  height: 24px;
}

@media (max-width: 920px) {
  .auth-page {
    grid-template-columns: 1fr;
  }

  .editorial-pane {
    display: none;
  }

  .mobile-brand {
    display: block;
  }

  .form-pane {
    padding: 20px;
    min-height: 100vh;
  }
}
</style>
