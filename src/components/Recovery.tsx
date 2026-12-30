import { useEffect, useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { ArchiveRestore, ArrowLeft, ArrowRight, FolderClock } from 'lucide-react'
import type { RecoveryRecord } from '../types'
import { fileCount, leaf } from '../utils'
import { Location, ManualRecovery, Warning } from './Shared'

interface Props {
  tokens: string[]
  warning?: string
  home: () => void
  restore: (token: string) => void
}

export default function Recovery({ tokens, warning, home, restore }: Props) {
  const [records, setRecords] = useState<(RecoveryRecord | null)[]>()
  useEffect(() => {
    let active = true
    Promise.all(tokens.map(async token => {
      try {
        const value = await invoke<Omit<RecoveryRecord, 'token'>>('describe_recovery', { receipt: token })
        return { ...value, token }
      } catch { return null }
    })).then(items => { if (active) setRecords(items) })
    return () => { active = false }
  }, [tokens])

  return <main className="workspace">
    <div className="split recovery">
      <aside className="summary">
        <div className="summary-copy">
          <ArchiveRestore className="result-symbol" />
          <h1 tabIndex={-1}>Recovery</h1>
          <p>Review files before restoring them. Thanos Snap checks each original name and stops at a conflict.</p>
          <ManualRecovery />
        </div>
      </aside>
      <section className="record-list">
        <h2>Saved moves</h2>
        <p>Records belong to this Windows account. Files are checked when you open a record.</p>
        {warning && <Warning>{warning}</Warning>}
        {!records && <p role="status">Reading records…</p>}
        {records?.length === 0 && <div className="empty-list">
          <FolderClock /><h3>No saved moves</h3><p>Your next move will appear here until you restore it.</p>
        </div>}
        {records?.map((r, i) => r ? <article className="record" key={r.folder}>
          <h3><bdi>{leaf(r.target)}</bdi></h3>
          <p>{fileCount(r.count)} · {new Date(r.created * 1000).toLocaleString()}</p>
          <bdi className="mono">{r.folder}</bdi>
          <Location target={r.target} />
          <button className="secondary" onClick={() => restore(r.token)}>Review restore<ArrowRight /></button>
        </article> : <Warning key={i}>A record could not be read. Check the original folder in File Explorer.</Warning>)}
      </section>
    </div>
    <footer className="actions"><button className="bare back" onClick={home}><ArrowLeft />Back to home</button></footer>
  </main>
}
