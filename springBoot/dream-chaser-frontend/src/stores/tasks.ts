import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { taskApi } from '@/api/endpoints'
import { getLastSevenDays, parseDate, toLocalDateKey } from '@/utils/date'
import type { PageResult, SortOrder, Task, TaskSortField } from '@/types/api'

export const useTaskStore = defineStore('tasks', () => {
  const allTasks = ref<Task[]>([])
  const pageData = ref<PageResult<Task>>({
    records: [],
    total: 0,
    size: 10,
    current: 1,
    pages: 1,
  })

  const query = reactive<{
    page: number
    pageSize: number
    name: string
    completed: boolean | null
    sortField: TaskSortField
    sortOrder: SortOrder
  }>({
    page: 1,
    pageSize: 10,
    name: '',
    completed: null,
    sortField: 'createTime',
    sortOrder: 'desc',
  })

  const loadingAll = ref(false)
  const loadingPage = ref(false)
  const mutatingIds = ref<Set<number>>(new Set())

  const totalCount = computed(() => allTasks.value.length)
  const completedCount = computed(() => allTasks.value.filter((t) => t.completed).length)
  const pendingCount = computed(() => allTasks.value.filter((t) => !t.completed).length)
  const completionRate = computed(() => {
    if (totalCount.value === 0) return 0
    return Math.round((completedCount.value / totalCount.value) * 100)
  })

  const todayCount = computed(() => {
    const todayKey = toLocalDateKey(new Date())
    return allTasks.value.filter((t) => {
      const d = parseDate(t.createTime)
      return d ? toLocalDateKey(d) === todayKey : false
    }).length
  })

  const lastSevenDaysActivity = computed(() => {
    const days = getLastSevenDays()
    const countMap = new Map<string, { total: number; done: number }>()
    days.forEach((d) => countMap.set(d.key, { total: 0, done: 0 }))

    allTasks.value.forEach((task) => {
      const parsed = parseDate(task.createTime)
      if (!parsed) return
      const key = toLocalDateKey(parsed)
      const entry = countMap.get(key)
      if (entry) {
        entry.total += 1
        if (task.completed) entry.done += 1
      }
    })

    const maxTotal = Math.max(1, ...Array.from(countMap.values()).map((v) => v.total))

    return days.map((d) => {
      const entry = countMap.get(d.key) ?? { total: 0, done: 0 }
      return {
        ...d,
        total: entry.total,
        done: entry.done,
        heightPercent: Math.round((entry.total / maxTotal) * 100),
      }
    })
  })

  const recentPendingTasks = computed(() => {
    return [...allTasks.value]
      .filter((t) => !t.completed)
      .sort((a, b) => (b.createTime ?? '').localeCompare(a.createTime ?? '') || b.id - a.id)
      .slice(0, 6)
  })

  function markMutating(id: number, active: boolean) {
    const next = new Set(mutatingIds.value)
    if (active) next.add(id)
    else next.delete(id)
    mutatingIds.value = next
  }

  async function fetchAll() {
    loadingAll.value = true
    try {
      allTasks.value = await taskApi.getAll()
    } finally {
      loadingAll.value = false
    }
  }

  async function fetchPage() {
    loadingPage.value = true
    try {
      pageData.value = await taskApi.getPage({
        page: query.page,
        pageSize: query.pageSize,
        name: query.name,
        completed: query.completed,
        sortField: query.sortField,
        sortOrder: query.sortOrder,
      })
    } finally {
      loadingPage.value = false
    }
  }

  async function refreshAll() {
    await Promise.all([fetchAll(), fetchPage()])
  }

  async function createTask(name: string) {
    const trimmed = name.trim()
    const created = await taskApi.create({ name: trimmed })
    query.page = 1
    await refreshAll()
    return created
  }

  async function toggleTask(task: Task) {
    const nextCompleted = !task.completed
    markMutating(task.id, true)
    try {
      if (task.version !== null && task.version !== undefined) {
        await taskApi.update(task.id, {
          name: task.name,
          completed: nextCompleted,
          version: task.version,
        })
      } else {
        await taskApi.forceUpdate(task.id, {
          name: task.name,
          completed: nextCompleted,
        })
      }
      await refreshAll()
    } finally {
      markMutating(task.id, false)
    }
  }

  async function saveTask(
    id: number,
    payload: { name: string; completed: boolean; version: number | null },
    force = false,
  ) {
    markMutating(id, true)
    try {
      if (force || payload.version === null) {
        await taskApi.forceUpdate(id, {
          name: payload.name.trim(),
          completed: payload.completed,
        })
      } else {
        await taskApi.update(id, {
          name: payload.name.trim(),
          completed: payload.completed,
          version: payload.version,
        })
      }
      await refreshAll()
    } finally {
      markMutating(id, false)
    }
  }

  async function removeTask(id: number) {
    markMutating(id, true)
    try {
      await taskApi.remove(id)
      if (pageData.value.records.length === 1 && query.page > 1) {
        query.page -= 1
      }
      await refreshAll()
    } finally {
      markMutating(id, false)
    }
  }

  function resetFilters() {
    query.page = 1
    query.name = ''
    query.completed = null
    query.sortField = 'createTime'
    query.sortOrder = 'desc'
  }

  function clearState() {
    allTasks.value = []
    pageData.value = { records: [], total: 0, size: query.pageSize, current: 1, pages: 1 }
    resetFilters()
  }

  return {
    allTasks,
    pageData,
    query,
    loadingAll,
    loadingPage,
    mutatingIds,
    totalCount,
    completedCount,
    pendingCount,
    completionRate,
    todayCount,
    lastSevenDaysActivity,
    recentPendingTasks,
    fetchAll,
    fetchPage,
    refreshAll,
    createTask,
    toggleTask,
    saveTask,
    removeTask,
    resetFilters,
    clearState,
  }
})
