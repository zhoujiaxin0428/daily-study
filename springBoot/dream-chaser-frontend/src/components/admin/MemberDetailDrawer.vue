<script setup lang="ts">
import { X, Calendar, ShieldCheck, User } from 'lucide-vue-next'
import { formatDateTime, formatJoinDays } from '@/utils/date'
import type { MemberUser } from '@/types/api'

defineProps<{
  member: MemberUser | null
  isSelf?: boolean
}>()

defineEmits<{
  (e: 'close'): void
}>()
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="member" class="drawer-backdrop" @click.self="$emit('close')">
        <Transition name="slide-over" appear>
          <aside class="drawer-panel" role="dialog" aria-modal="true" aria-label="成员详情">
            <header class="drawer-head">
              <h2>成员信息</h2>
              <button type="button" class="icon-btn" aria-label="关闭" @click="$emit('close')">
                <X :size="18" />
              </button>
            </header>

            <div class="drawer-body">
              <div class="hero-profile">
                <div class="big-avatar" :class="{ admin: member.role === 'ADMIN' }">
                  {{ member.username.slice(0, 2).toUpperCase() }}
                </div>
                <div class="hero-name-row">
                  <span class="hero-name">{{ member.username }}</span>
                  <span v-if="isSelf" class="badge badge-accent">当前账号</span>
                </div>
                <span
                  class="badge"
                  :class="member.role === 'ADMIN' ? 'badge-accent' : 'badge-neutral'"
                >
                  {{ member.role === 'ADMIN' ? '管理员' : '普通成员' }}
                </span>
              </div>

              <div class="info-list">
                <div class="info-row">
                  <span class="info-k">
                    <ShieldCheck v-if="member.role === 'ADMIN'" :size="14" />
                    <User v-else :size="14" />
                    身份角色
                  </span>
                  <span class="info-v">{{ member.role === 'ADMIN' ? '管理员' : '普通成员' }}</span>
                </div>

                <div class="info-row">
                  <span class="info-k"><Calendar :size="14" /> 注册时间</span>
                  <span class="info-v mono">{{ formatDateTime(member.createTime) }}</span>
                </div>

                <div class="info-row">
                  <span class="info-k"><Calendar :size="14" /> 加入时长</span>
                  <span class="info-v">{{ formatJoinDays(member.createTime) }}</span>
                </div>
              </div>
            </div>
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
  max-width: 390px;
  height: 100%;
  background: var(--bg-surface);
  border-left: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
}

.drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 22px;
  border-bottom: 1px solid var(--border-subtle);
}

.drawer-head h2 {
  font-size: 16px;
  font-weight: 600;
}

.drawer-body {
  padding: 26px 22px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.hero-profile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 20px;
  border-radius: var(--radius-md);
  background: var(--bg-canvas);
  border: 1px solid var(--border-subtle);
}

.big-avatar {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background: var(--bg-subtle);
  color: var(--text-primary);
  font-size: 18px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.big-avatar.admin {
  background: linear-gradient(135deg, var(--accent), #e38c56);
  color: #ffffff;
}

.hero-name-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hero-name {
  font-size: 18px;
  font-weight: 700;
}

.info-list {
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-md);
  border: 1px solid var(--border-subtle);
  overflow: hidden;
}

.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 15px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-surface);
}

.info-row:last-child {
  border-bottom: none;
}

.info-k {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  color: var(--text-muted);
}

.info-v {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
}
</style>
