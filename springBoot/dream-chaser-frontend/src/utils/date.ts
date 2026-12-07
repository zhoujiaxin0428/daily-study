export function getTimeGreeting(date = new Date()): string {
  const hour = date.getHours()
  if (hour < 6) return '夜深了'
  if (hour < 11) return '早安'
  if (hour < 14) return '午安'
  if (hour < 18) return '下午好'
  return '晚上好'
}

export function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const normalized = value.includes('T') ? value : value.replace(' ', 'T')
  const parsed = new Date(normalized)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function formatDateTime(value: string | null | undefined): string {
  const d = parseDate(value)
  if (!d) return '—'
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${day} ${hh}:${mm}`
}

export function formatTimeOnly(value: string | null | undefined): string {
  const d = parseDate(value)
  if (!d) return '--:--'
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function formatRelativeTime(value: string | null | undefined): string {
  const d = parseDate(value)
  if (!d) return '刚刚'
  const diffMs = Date.now() - d.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return '刚刚'
  if (diffMin < 60) return `${diffMin} 分钟前`
  const diffHour = Math.floor(diffMin / 60)
  if (diffHour < 24) return `${diffHour} 小时前`
  const diffDay = Math.floor(diffHour / 24)
  if (diffDay < 7) return `${diffDay} 天前`
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${m}/${day}`
}

export function formatJoinDays(value: string | null | undefined): string {
  const d = parseDate(value)
  if (!d) return '—'
  const days = Math.max(0, Math.floor((Date.now() - d.getTime()) / (24 * 3600 * 1000)))
  if (days === 0) return '今天加入'
  return `已加入 ${days} 天`
}

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getLastSevenDays(): Array<{ key: string; label: string; shortDay: string }> {
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  const list: Array<{ key: string; label: string; shortDay: string }> = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    list.push({
      key: toLocalDateKey(d),
      label: i === 0 ? '今天' : `周${weekdays[d.getDay()]}`,
      shortDay: `${d.getMonth() + 1}/${d.getDate()}`,
    })
  }
  return list
}
