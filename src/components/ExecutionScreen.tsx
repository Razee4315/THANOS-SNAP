import { ArrowLeft, ArchiveRestore, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import type { Progress } from '../types'
import { ManualRecovery, Orbit } from './Shared'

export default function ExecutionScreen({ progress, stop }: { progress: Progress, stop: () => void }) {
  const [stopping, setStopping] = useState(false)
  return <main className="state-screen">
    <section>
      <div className="eyebrow">Local operation</div>
      <h1 tabIndex={-1} aria-live="polite">{stopping ? 'Stopping safely…' : progress.phase}</h1>
      {progress.total > 0 && <>
        <progress max={progress.total} value={progress.done} aria-label={progress.phase} />
        <p>{progress.done} of {progress.total} files</p>
      </>}
      {progress.phase !== 'Choose a folder' && <button className="secondary" disabled={stopping}
        onClick={() => { setStopping(true); stop() }}>Stop</button>}
      <p>Stopping leaves completed moves in place. You can review the result before continuing.</p>
    </section>
    <Orbit />
  </main>
}

export function Blocked({ message, recovery, back }: { message: string, recovery?: boolean, back: () => void }) {
  return <main className="state-screen blocked">
    <section>
      <ShieldAlert className="result-symbol caution-icon" />
      <h1 tabIndex={-1}>{recovery ? 'Restore paused' : 'Review stopped'}</h1>
      <p role="alert">{message}</p>
      {recovery && <ManualRecovery />}
      <button className="secondary" onClick={back}>
        {recovery ? <ArchiveRestore /> : <ArrowLeft />}{recovery ? 'Back to recovery' : 'Back to home'}
      </button>
    </section>
  </main>
}
