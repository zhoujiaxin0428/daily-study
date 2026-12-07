import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ThemeMode = 'light' | 'dark'

const THEME_KEY = 'dream_chaser_theme'

export const useThemeStore = defineStore('theme', () => {
  const mode = ref<ThemeMode>('light')

  function apply(next: ThemeMode) {
    mode.value = next
    document.documentElement.dataset.theme = next
    localStorage.setItem(THEME_KEY, next)
  }

  function init() {
    const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null
    if (saved === 'light' || saved === 'dark') {
      apply(saved)
    } else {
      apply('light')
    }
  }

  function toggle() {
    apply(mode.value === 'light' ? 'dark' : 'light')
  }

  return { mode, init, apply, toggle }
})
