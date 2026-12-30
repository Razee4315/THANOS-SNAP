export type ThemeName = 'eclipse' | 'daylight' | 'nebula'
export type Operation = 'move' | 'restore'
export type Status = Operation | 'keep' | 'skipped' | 'moved' | 'restored' | 'kept' | 'failed' | 'unattempted'

export interface FileItem {
  name: string
  size: number
  status: Status
  reason: string | null
}

export interface Preview {
  id: string
  operation: Operation
  target: string
  recovery: string
  items: FileItem[]
  selected: number
  eligible: number
  skipped: number
}

export interface Outcome {
  operation: Operation
  moved: number
  restored: number
  kept: number
  skipped: number
  failed: number
  notAttempted: number
  issue: string | null
  receipt: string | null
  items: FileItem[]
}

export interface Progress {
  phase: string
  done: number
  total: number
}

export interface RecoveryRecord {
  token: string
  target: string
  folder: string
  count: number
  created: number
}

export type Screen =
  | { kind: 'home' }
  | { kind: 'recovery' }
  | { kind: 'preview', plan: Preview, source?: string }
  | { kind: 'result', plan: Preview, outcome: Outcome, warning?: string }
  | { kind: 'working', progress: Progress }
  | { kind: 'blocked', message: string, recovery?: boolean }
