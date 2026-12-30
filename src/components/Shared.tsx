import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { AlertCircle, ChevronDown, X } from 'lucide-react'
import { useTheme } from '../contexts/ThemeContext'
import { drawOrbit } from '../orbit'
import { leaf } from '../utils'

export function Orbit() {
  const { theme } = useTheme()
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current) drawOrbit(canvas.current, theme)
  }, [theme])
  return <canvas className="orbit" aria-hidden="true" ref={canvas} width="560" height="440" />
}

export function Modal({ title, close, children }: { title: string, close: () => void, children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const element = ref.current!
    const opener = document.activeElement
    element.showModal()
    return () => {
      element.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])
  function cycleFocus(e: KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== 'Tab') return
    const controls = e.currentTarget.querySelectorAll<HTMLElement>(
      'button:enabled, input:enabled, [tabindex="0"]',
    )
    const first = controls[0]
    const last = controls[controls.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  return <dialog ref={ref} aria-labelledby="dialog-title" onKeyDown={cycleFocus}
    onCancel={e => { e.preventDefault(); close() }}>
    <div className="dialog-head">
      <h2 id="dialog-title">{title}</h2>
      <button className="bare icon" title="Close dialog" aria-label="Close dialog" onClick={close}><X /></button>
    </div>
    {children}
  </dialog>
}

export function Location({ target, show = false }: { target: string, show?: boolean }) {
  return <details className="location" open={show}>
    <summary><ChevronDown size={15} />Full folder path</summary>
    <bdi className="path" data-private>{target}</bdi>
  </details>
}

export function Warning({ children }: { children: ReactNode }) {
  return <div className="warning" role="alert"><AlertCircle /><div>{children}</div></div>
}

export function ManualRecovery({ folder, target }: { folder?: string, target?: string }) {
  return <div className="manual">
    <h2>Restore in File Explorer</h2>
    <p>Open {target ? <bdi>{leaf(target)}</bdi> : 'the original folder'} and look for {folder ?
      <bdi className="mono">{folder}</bdi> : <strong>Snap Recovery</strong>}.
      Move the files you need back to the parent folder. Keep both copies if a name conflicts.</p>
    <p>Recovery uses the same disk. Keep that folder intact and maintain a separate backup.</p>
  </div>
}
