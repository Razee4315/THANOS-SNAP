import { useState } from 'react'
import { ArchiveRestore, ArrowDown, FolderInput, ShieldCheck } from 'lucide-react'
import type { Preview } from '../types'
import { canConfirm, fileCount, leaf, phraseFor } from '../utils'
import { Modal } from './Shared'

interface Props {
  plan: Preview
  cancel: () => void
  confirm: (value: string, accepted: boolean) => void
}

export default function ConfirmationModal({ plan, cancel, confirm }: Props) {
  const [value, setValue] = useState('')
  const [accepted, setAccepted] = useState(false)
  const restoring = plan.operation === 'restore'
  const action = restoring ? 'Restore' : 'Move'
  const text = `${action} ${fileCount(plan.selected)}`
  const phrase = phraseFor(plan.operation, plan.selected)
  const valid = canConfirm(plan.operation, plan.selected, value, accepted)
  const hint = value && value !== phrase ? 'Match the capital letters, space and number.'
    : !accepted ? 'Check the review box above to continue.'
    : !value ? 'Enter the phrase exactly as shown.' : 'Ready. Use the button below to continue.'
  return <Modal title={`${text}?`} close={cancel}>
    <div className="dialog-body confirmation">
      <div className="route">
        <div><FolderInput /><span>From</span><bdi>{restoring ? plan.recovery : leaf(plan.target)}</bdi></div>
        <div><ArrowDown /><span>To</span><bdi>{restoring ? leaf(plan.target) : plan.recovery}</bdi></div>
        <div className="path" data-private>{plan.target}</div>
      </div>
      <ul className="review-files" aria-label="Confirmed selection" tabIndex={0}>
        {plan.items.filter(item => item.status === plan.operation).map(item =>
          <li key={item.name}><bdi>{item.name}</bdi></li>)}
      </ul>
      <p className="caution"><ShieldCheck size={18} />
        {restoring ? 'Existing files block restoration. The empty recovery folder will be removed after a complete restore.' :
          'Files move to a new subfolder on the same disk. Keep it intact to restore them. This is not a backup.'}
      </p>
      <label className="check-line"><input type="checkbox" checked={accepted}
        onChange={e => setAccepted(e.currentTarget.checked)} />
        I’ve reviewed the files and destination.</label>
      <label className="phrase">Type <code>{phrase}</code> to confirm
        <input autoComplete="off" autoCorrect="off" spellCheck={false} type="text" value={value}
          aria-describedby="confirm-help" onFocus={e => e.currentTarget.closest('label')?.nextElementSibling?.scrollIntoView({ block: 'nearest' })}
          onChange={e => setValue(e.currentTarget.value)} />
      </label>
      <span id="confirm-help" className="helper" aria-live="polite">{hint}</span>
    </div>
    <div className="dialog-actions">
      <button className="secondary" onClick={cancel}>Cancel</button>
      <button className="primary" disabled={!valid} onClick={() => valid && confirm(value, accepted)}>
        {restoring ? <ArchiveRestore /> : <FolderInput />}{text}
      </button>
    </div>
  </Modal>
}
