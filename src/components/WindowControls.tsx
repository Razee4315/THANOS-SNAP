import { useEffect, useState } from 'react'
import { ArchiveRestore, Copy, Minus, Settings2, Square, X } from 'lucide-react'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { isTauri } from '@tauri-apps/api/core'
import logo from '../assets/logo.svg'

interface Props {
  home: boolean
  busy: boolean
  recovery: () => void
  settings: () => void
}

const win = isTauri() ? getCurrentWindow() : null

export default function WindowControls({ home, busy, recovery, settings }: Props) {
  const [maximized, setMaximized] = useState(false)
  useEffect(() => {
    if (!win) return
    const sync = () => { void win.isMaximized().then(setMaximized) }
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [])
  const maximizeLabel = maximized ? 'Restore window' : 'Maximize'
  return <header className="titlebar" data-tauri-drag-region>
    <div className="brand" data-tauri-drag-region>
      <img src={logo} alt="" draggable="false" /> Thanos Snap
    </div>
    <div className="drag" data-tauri-drag-region />
    {home && <button className="bare header-action" onClick={recovery} aria-label="Recovery" title="Recovery">
      <ArchiveRestore size={17} /><span>Recovery</span>
    </button>}
    <button className="bare icon" onClick={settings} disabled={busy} aria-label="Settings" title="Settings">
      <Settings2 size={18} />
    </button>
    <div className="chrome">
      <button className="bare" onClick={() => win?.minimize()} aria-label="Minimize" title="Minimize"><Minus size={16} /></button>
      <button className="bare" onClick={() => win?.toggleMaximize()} aria-label={maximizeLabel} title={maximizeLabel}>
        {maximized ? <Copy size={13} /> : <Square size={13} />}
      </button>
      <button className="bare close" onClick={() => win?.close()} aria-label="Close" title="Close" disabled={busy}><X size={17} /></button>
    </div>
  </header>
}
