<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'

defineProps<{
  checked: boolean
  loading?: boolean
  label?: string
}>()

defineEmits<{
  (e: 'toggle'): void
}>()
</script>

<template>
  <button
    type="button"
    class="tactile-check"
    :class="{ checked, loading }"
    :disabled="loading"
    :aria-label="label || (checked ? '标记为未完成' : '标记为已完成')"
    :aria-pressed="checked"
    @click.stop="$emit('toggle')"
  >
    <Loader2 v-if="loading" :size="12" class="spin" />
    <svg v-else viewBox="0 0 16 16" fill="none" class="check-svg">
      <path
        d="M3.6 8.3L6.6 11.2L12.5 5.1"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        class="check-path"
      />
    </svg>
  </button>
</template>

<style scoped>
.tactile-check {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border: 1.7px solid var(--border-strong);
  background: transparent;
  color: #ffffff;
  transition:
    background-color 180ms var(--ease-out),
    border-color 180ms var(--ease-out),
    transform 150ms var(--ease-out),
    box-shadow 180ms var(--ease-out);
}

.tactile-check:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent-soft);
}

.tactile-check:active:not(:disabled) {
  transform: scale(0.88);
}

.tactile-check.checked {
  border-color: var(--success);
  background: var(--success);
  box-shadow: 0 2px 6px rgba(42, 133, 100, 0.28);
}

.tactile-check.checked:hover:not(:disabled) {
  border-color: var(--success);
  background: var(--success);
  opacity: 0.9;
}

.tactile-check.loading {
  border-color: var(--border-default);
  color: var(--text-muted);
  background: var(--bg-subtle);
}

.check-svg {
  width: 13px;
  height: 13px;
}

.check-path {
  stroke-dasharray: 16;
  stroke-dashoffset: 16;
  opacity: 0;
  transition: stroke-dashoffset 220ms var(--ease-out), opacity 140ms ease;
}

.tactile-check.checked .check-path {
  stroke-dashoffset: 0;
  opacity: 1;
}
</style>
