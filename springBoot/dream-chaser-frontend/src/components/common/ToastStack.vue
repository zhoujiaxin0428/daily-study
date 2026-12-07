<script setup lang="ts">
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-vue-next'
import { useToastStore } from '@/stores/toast'

const toast = useToastStore()
</script>

<template>
  <Teleport to="body">
    <div class="toast-stack" role="region" aria-label="系统通知">
      <TransitionGroup name="toast">
        <div
          v-for="item in toast.items"
          :key="item.id"
          class="toast-card"
          :class="`variant-${item.variant}`"
        >
          <div class="toast-icon">
            <CheckCircle2 v-if="item.variant === 'success'" :size="17" />
            <AlertCircle v-else-if="item.variant === 'error'" :size="17" />
            <AlertTriangle v-else-if="item.variant === 'warning'" :size="17" />
            <Info v-else :size="17" />
          </div>
          <div class="toast-body">
            <div class="toast-title">{{ item.title }}</div>
            <div v-if="item.description" class="toast-desc">{{ item.description }}</div>
            <button
              v-if="item.actionLabel && item.onAction"
              class="toast-action"
              @click="
                () => {
                  item.onAction?.()
                  toast.dismiss(item.id)
                }
              "
            >
              {{ item.actionLabel }}
            </button>
          </div>
          <button class="toast-close" aria-label="关闭通知" @click="toast.dismiss(item.id)">
            <X :size="14" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 380px;
  width: calc(100vw - 32px);
  pointer-events: none;
}

.toast-card {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 13px 14px;
  border-radius: var(--radius-md);
  background: var(--bg-surface);
  border: 1px solid var(--border-default);
  box-shadow: var(--shadow-lg);
}

.toast-icon {
  flex-shrink: 0;
  margin-top: 1px;
}

.variant-success .toast-icon {
  color: var(--success);
}

.variant-error .toast-icon {
  color: var(--danger);
}

.variant-warning .toast-icon {
  color: var(--warning);
}

.variant-info .toast-icon {
  color: var(--info);
}

.toast-body {
  flex: 1;
  min-width: 0;
}

.toast-title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text-primary);
  line-height: 1.35;
}

.toast-desc {
  margin-top: 3px;
  font-size: 12.5px;
  color: var(--text-secondary);
  line-height: 1.45;
  word-break: break-word;
}

.toast-action {
  margin-top: 7px;
  font-size: 12px;
  font-weight: 600;
  color: var(--accent);
}

.toast-action:hover {
  text-decoration: underline;
}

.toast-close {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  color: var(--text-muted);
}

.toast-close:hover {
  background: var(--bg-subtle);
  color: var(--text-primary);
}

.toast-enter-active,
.toast-leave-active {
  transition: all 240ms var(--ease-out);
}

.toast-enter-from {
  opacity: 0;
  transform: translateY(12px) scale(0.96);
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(18px) scale(0.96);
}
</style>
