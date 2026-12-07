import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { memberApi } from '@/api/endpoints'
import { getLastSevenDays, parseDate, toLocalDateKey } from '@/utils/date'
import type { MemberUser } from '@/types/api'

export const useMembersStore = defineStore('members', () => {
  const list = ref<MemberUser[]>([])
  const loading = ref(false)

  const totalCount = computed(() => list.value.length)
  const adminCount = computed(() => list.value.filter((u) => u.role === 'ADMIN').length)
  const regularCount = computed(() => totalCount.value - adminCount.value)

  const recentSevenDaysCount = computed(() => {
    const cutoff = Date.now() - 7 * 24 * 3600 * 1000
    return list.value.filter((u) => {
      const d = parseDate(u.createTime)
      return d ? d.getTime() >= cutoff : false
    }).length
  })

  const registrationTrend = computed(() => {
    const days = getLastSevenDays()
    const map = new Map<string, number>()
    days.forEach((d) => map.set(d.key, 0))

    list.value.forEach((u) => {
      const d = parseDate(u.createTime)
      if (!d) return
      const key = toLocalDateKey(d)
      if (map.has(key)) {
        map.set(key, (map.get(key) ?? 0) + 1)
      }
    })

    const max = Math.max(1, ...Array.from(map.values()))
    return days.map((d) => {
      const count = map.get(d.key) ?? 0
      return {
        ...d,
        count,
        heightPercent: Math.round((count / max) * 100),
      }
    })
  })

  const latestMembers = computed(() => {
    return [...list.value]
      .sort((a, b) => (b.createTime ?? '').localeCompare(a.createTime ?? '') || b.id - a.id)
      .slice(0, 6)
  })

  function setMembers(items: MemberUser[]) {
    list.value = items
  }

  async function fetchMembers() {
    loading.value = true
    try {
      list.value = await memberApi.getAll()
    } finally {
      loading.value = false
    }
  }

  function clear() {
    list.value = []
  }

  return {
    list,
    loading,
    totalCount,
    adminCount,
    regularCount,
    recentSevenDaysCount,
    registrationTrend,
    latestMembers,
    setMembers,
    fetchMembers,
    clear,
  }
})
