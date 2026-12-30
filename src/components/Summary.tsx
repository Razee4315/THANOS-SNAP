import { ArchiveRestore, ArrowLeft, CheckCircle2, CircleAlert } from 'lucide-react'
import type { Outcome, Preview } from '../types'
import { fileCount, leaf } from '../utils'
import Inventory from './Inventory'
import { Location, ManualRecovery, Warning } from './Shared'

interface Props {
  plan: Preview
  outcome: Outcome
  warning?: string
  home: () => void
  restore: (token: string) => void
}

export default function Summary({ plan, outcome, warning, home, restore }: Props) {
  const restoring = plan.operation === 'restore'
  const done = restoring ? outcome.restored : outcome.moved
  const complete = done === plan.selected
  const pending = restoring ? !complete : done > 0
  const token = outcome.receipt
  return <main className="workspace">
    <div className="split result">
      <aside className="summary">
        <div className="summary-copy">
          {complete ? <CheckCircle2 className="result-symbol" /> : <CircleAlert className="result-symbol caution-icon" />}
          <div className="eyebrow">{complete ? 'Complete' : 'Stopped early'}</div>
          <h1 tabIndex={-1}>{fileCount(done)} {restoring ? 'restored' : 'moved'}</h1>
          <dl className="totals">
            {!restoring && <><div><dt>Kept</dt><dd>{outcome.kept}</dd></div>
              <div><dt>Skipped</dt><dd>{outcome.skipped}</dd></div></>}
            <div><dt>Failed</dt><dd>{outcome.failed}</dd></div>
            <div><dt>Not attempted</dt><dd>{outcome.notAttempted}</dd></div>
          </dl>
          {pending && <div className="recovery-hint"><ArchiveRestore />
            <div>Recovery folder<bdi className="mono">{plan.recovery}</bdi></div></div>}
          {restoring && complete && <p>The reviewed files are back in their original folder.</p>}
        </div>
      </aside>
      <section className="work-area">
        <div className="work-heading">
          <div className="eyebrow">Operation log</div>
          <h2><bdi>{leaf(plan.target)}</bdi></h2>
          <Location target={plan.target} />
          {outcome.issue && <Warning>{outcome.issue}</Warning>}
          {warning && <Warning>{warning}</Warning>}
          {pending && (token && !warning ? <p>You can also restore from Recovery on the home screen. Keep the recovery folder intact.</p> :
            <ManualRecovery target={plan.target} folder={plan.recovery} />)}
        </div>
        <Inventory items={outcome.items} />
      </section>
    </div>
    <footer className="actions">
      <button className={token ? 'bare back' : 'secondary'} onClick={home}><ArrowLeft />Back to home</button>
      {token && <button className="primary" onClick={() => restore(token)}><ArchiveRestore />
        {restoring ? 'Review remaining files' : 'Restore files'}
      </button>}
    </footer>
  </main>
}
