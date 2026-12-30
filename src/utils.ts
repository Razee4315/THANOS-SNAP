import type { FileItem, Operation, Status } from './types'

export const fileCount = (n: number) => `${n} ${n === 1 ? 'file' : 'files'}`
export const leaf = (path: string) => path.split(/[\\/]/).pop() || path
export const phraseFor = (op: Operation, count: number) => `${op.toUpperCase()} ${count}`
export const canConfirm = (op: Operation, count: number, value: string, accepted: boolean) =>
  count > 0 && accepted && value === phraseFor(op, count)

export const statuses: Record<Status, string> = {
  move: 'Move', keep: 'Keep', skipped: 'Skipped', restore: 'Restore', kept: 'Kept',
  restored: 'Restored', moved: 'Moved', failed: 'Failed', unattempted: 'Not attempted',
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']
  const power = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${Number((bytes / 1024 ** power).toFixed(1))} ${units[power]}`
}

export function filterItems(items: FileItem[], status: Status | 'all', query: string) {
  const normalized = query.trim().toLowerCase()
  return items.filter(item => (status === 'all' || item.status === status) &&
    item.name.toLowerCase().includes(normalized))
}

export function readSetting(name: string) {
  try { return window.localStorage.getItem(name) } catch { return null }
}

export function writeSetting(name: string, value: string) {
  try {
    window.localStorage.setItem(name, value)
    return window.localStorage.getItem(name) === value
  } catch { return false }
}

// Keep recovery receipts independent of appearance. An unreadable store must never
// be overwritten with a fresh empty list.
const RECEIPTS = 'thanos.receipts.v1'
export function loadReceipts(): string[] {
  const stored = window.localStorage.getItem(RECEIPTS)
  const records: unknown = stored === null ? [] : JSON.parse(stored)
  if (!Array.isArray(records) || !records.every(item => typeof item === 'string')) {
    throw new Error('Recovery history could not be read.')
  }
  return records
}

export function updateReceipts(previous: string | undefined, next: string | null) {
  try {
    const records = loadReceipts().filter(t => t !== previous && t !== next)
    if (next) records.unshift(next)
    return writeSetting(RECEIPTS, JSON.stringify(records))
  } catch { return false }
}
