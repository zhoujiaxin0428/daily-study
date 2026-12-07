<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: 'sm' | 'md' | 'lg'
    showSubtitle?: boolean
  }>(),
  {
    size: 'md',
    showSubtitle: false,
  },
)
</script>

<template>
  <div class="brand-mark" :class="`size-${size}`">
    <div class="brand-icon" aria-hidden="true">
      <svg viewBox="0 0 36 36" fill="none">
        <rect width="36" height="36" rx="10" fill="currentColor" />
        <path
          d="M10.5 24L18 10.5L25.5 24H10.5Z"
          stroke="white"
          stroke-width="2.1"
          stroke-linejoin="round"
        />
        <circle cx="18" cy="19.5" r="2.2" fill="white" />
      </svg>
    </div>
    <div class="brand-text">
      <span class="brand-name">DreamChaser</span>
      <span v-if="showSubtitle" class="brand-sub">逐梦任务工作台</span>
    </div>
  </div>
</template>

<style scoped>
.brand-mark {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  user-select: none;
}

.brand-icon {
  color: var(--accent);
  flex-shrink: 0;
  display: grid;
  place-items: center;
  filter: drop-shadow(0 2px 6px rgba(212, 96, 60, 0.22));
}

.size-sm .brand-icon svg {
  width: 28px;
  height: 28px;
}

.size-md .brand-icon svg {
  width: 32px;
  height: 32px;
}

.size-lg .brand-icon svg {
  width: 38px;
  height: 38px;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.15;
}

.brand-name {
  font-weight: 700;
  letter-spacing: -0.025em;
  color: var(--text-primary);
}

.size-sm .brand-name {
  font-size: 14.5px;
}

.size-md .brand-name {
  font-size: 15.5px;
}

.size-lg .brand-name {
  font-size: 18px;
}

.brand-sub {
  font-size: 11px;
  color: var(--text-muted);
  margin-top: 2px;
  letter-spacing: 0.02em;
}
</style>
