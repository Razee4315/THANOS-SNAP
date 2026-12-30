import { ArrowLeft, ArrowRight, ArchiveRestore, FolderOpen, ShieldCheck } from 'lucide-react'
import { fileCount, leaf } from '../utils'
import type { Preview } from '../types'
import Inventory from './Inventory'
import { Location, Orbit } from './Shared'

export default function PreviewScreen({ plan, cancel, confirm }: { plan: Preview, cancel: () => void, confirm: () => void }) {
  const restore = plan.operation === 'restore'
  const label = restore ? 'Ready to restore' : 'Random selection'
  return <main className="workspace">
    <div className="split">
      <aside className="summary">
        <Orbit />
        <div className="summary-copy">
          <div className="eyebrow">{label}</div>
          <div className="quantity"><strong>{plan.selected}</strong>
            <span>{restore ? fileCount(plan.selected).split(' ')[1] : `of ${plan.eligible} eligible`}</span>
          </div>
          <h2>{restore ? 'Back to the original' : plan.selected ? `${plan.selected === 1 ? 'File' : 'Files'} to move` : 'No files to move'}</h2>
          <p>{restore ? 'Existing files are never overwritten.' : plan.selected ?
            'Half, rounded down. Skipped items stay put.' : 'You need at least two eligible files to make a selection.'}</p>
          {plan.selected > 0 && <div className="recovery-hint"><ArchiveRestore size={17} />
            <span>{restore ? <>From <bdi>{plan.recovery}</bdi></> : 'Keep the recovery folder intact to restore your files.'}</span>
          </div>}
        </div>
      </aside>
      <section className="work-area">
        <div className="work-heading">
          <div className="eyebrow"><FolderOpen size={15} />{restore ? 'Restore to' : 'Folder preview'}</div>
          <h1 tabIndex={-1}><bdi>{leaf(plan.target)}</bdi></h1>
          <Location target={plan.target} />
        </div>
        <Inventory items={plan.items} />
      </section>
    </div>
    <footer className="actions">
      <button className="bare back" onClick={cancel}><ArrowLeft />{plan.selected ? 'Cancel' : 'Back'}</button>
      <span className="quiet"><ShieldCheck size={16} />{restore ? 'Files are still in recovery' : 'Nothing has moved yet'}</span>
      {plan.selected > 0 && <button className="primary" onClick={confirm}>Review {fileCount(plan.selected)}<ArrowRight /></button>}
    </footer>
  </main>
}
