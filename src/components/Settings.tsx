import { Check, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { themes, useTheme } from '../contexts/ThemeContext'
import type { ThemeName } from '../types'
import { Modal } from './Shared'

export default function Settings({ close }: { close: () => void }) {
  const { theme, setTheme, reduce, setReduce } = useTheme()
  return <Modal title="Settings" close={close}>
    <div className="dialog-body settings">
      <h3><SlidersHorizontal />Appearance</h3>
      <div className="swatches" role="group" aria-label="Theme">
        {(Object.keys(themes) as ThemeName[]).map(name =>
          <button key={name} className="swatch" aria-pressed={name === theme} onClick={() => setTheme(name)}>
            <span className={`sample ${name}`}><i /></span>
            {themes[name]}{name === theme && <Check size={16} />}
          </button>)}
      </div>
      <label className="check-line"><input type="checkbox" checked={reduce} onChange={e => setReduce(e.currentTarget.checked)} />
        Reduce motion</label>
      <p>Windows motion preferences are always respected.</p>
      <div className="divider" />
      <h3><ShieldCheck />File safeguards</h3>
      <p>Choose a regular folder on a fixed local NTFS drive. Only files directly inside it can be picked.</p>
      <p>Folders, links, hidden and read-only items, lockfiles and known key file types are skipped. A folder can contain up to 4,000 items.</p>
      <p>Open Recovery from the home screen to review a previous move. Keep independent backups of important files.</p>
      <p className="version">Thanos Snap · v0.2.0</p>
    </div>
    <div className="dialog-actions">
      <button className="bare" onClick={() => { setTheme('eclipse'); setReduce(false) }}>Reset appearance</button>
      <button className="primary" onClick={close}>Done</button>
    </div>
  </Modal>
}
