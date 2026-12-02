export function formatDay(iso: string | Date) {
  const date = typeof iso === 'string' ? new Date(iso) : iso
  if (Number.isNaN(date.getTime())) return 'Unscheduled'

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function formatDue(iso: string | null | undefined) {
  if (!iso) return { label: 'No date', urgent: false }

  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return { label: 'No date', urgent: false }

  const today = new Date()
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const startOfDue = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const days = Math.round((startOfDue.getTime() - startOfToday.getTime()) / 86_400_000)

  if (days === 0) return { label: 'Today', urgent: true }
  if (days === 1) return { label: 'Tomorrow', urgent: true }
  if (days < 0) return { label: `${Math.abs(days)}d overdue`, urgent: true }

  return { label: formatDay(date), urgent: days <= 3 }
}

export function relativeTime(iso: string | null | undefined) {
  if (!iso) return ''

  const date = new Date(iso)
  const seconds = Math.round((Date.now() - date.getTime()) / 1000)
  if (Number.isNaN(seconds)) return ''
  if (seconds < 60) return 'just now'

  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`

  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d ago`

  return formatDay(date)
}

export function initials(name: string | null | undefined) {
  if (!name) return '--'

  return name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export function longDate(date: Date = new Date()) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date)
}
