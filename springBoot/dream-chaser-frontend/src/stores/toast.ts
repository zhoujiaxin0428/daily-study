import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastVariant = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: number
  variant: ToastVariant
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
}

export const useToastStore = defineStore('toast', () => {
  const items = ref<ToastItem[]>([])
  let nextId = 1

  function dismiss(id: number) {
    items.value = items.value.filter((t) => t.id !== id)
  }

  function push(payload: Omit<ToastItem, 'id'> & { duration?: number }) {
    const id = nextId++
    const item: ToastItem = {
      id,
      variant: payload.variant,
      title: payload.title,
      description: payload.description,
      actionLabel: payload.actionLabel,
      onAction: payload.onAction,
    }
    items.value.push(item)
    const duration = payload.duration ?? (payload.variant === 'error' ? 5200 : 3400)
    if (duration > 0) {
      window.setTimeout(() => dismiss(id), duration)
    }
    return id
  }

  function success(title: string, description?: string) {
    return push({ variant: 'success', title, description })
  }

  function error(title: string, description?: string, opts?: { actionLabel?: string; onAction?: () => void }) {
    return push({ variant: 'error', title, description, ...opts })
  }

  function warning(title: string, description?: string, opts?: { actionLabel?: string; onAction?: () => void }) {
    return push({ variant: 'warning', title, description, ...opts })
  }

  function info(title: string, description?: string) {
    return push({ variant: 'info', title, description })
  }

  return { items, push, dismiss, success, error, warning, info }
})
