import { useEffect, useRef, useState } from 'react'
import { Channel, invoke } from '@tauri-apps/api/core'
import { ThemeProvider } from './contexts/ThemeContext'
import type { Outcome, Preview, Progress, Screen } from './types'
import { loadReceipts, updateReceipts } from './utils'
import WindowControls from './components/WindowControls'
import FolderSelect from './components/FolderSelect'
import PreviewScreen from './components/Preview'
import ConfirmationModal from './components/ConfirmationModal'
import ExecutionScreen, { Blocked } from './components/ExecutionScreen'
import Summary from './components/Summary'
import Recovery from './components/Recovery'
import Settings from './components/Settings'

const storeWarning = 'Could not save recovery history. Keep this window open to restore now, or use the Snap Recovery folder in File Explorer.'

function App() {
  const [screen, setScreen] = useState<Screen>({ kind: 'home' })
  const [settings, setSettings] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [tokens, setTokens] = useState<string[]>(() => {
    try { return loadReceipts() } catch { return [] }
  })
  const [warning, setWarning] = useState<string | undefined>(() => {
    try { loadReceipts(); return undefined } catch { return storeWarning }
  })
  const pending = useRef(false)
  useEffect(() => {
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [screen.kind])

  const home = () => setScreen({ kind: 'home' })
  const recovery = () => setScreen({ kind: 'recovery' })
  async function run<T>(label: string, restoring: boolean, action: (progress: Channel<Progress>) => Promise<T>, finish: (result: T) => void) {
    if (pending.current) return
    pending.current = true
    setConfirming(false)
    setScreen({ kind: 'working', progress: { phase: label, done: 0, total: 0 } })
    const channel = new Channel<Progress>()
    let active = true
    channel.onmessage = progress => {
      if (active) setScreen({ kind: 'working', progress })
    }
    try { finish(await action(channel)) }
    catch (e) { setScreen({ kind: 'blocked', message: String(e), recovery: restoring }) }
    finally { active = false; pending.current = false }
  }

  function choose() {
    void run('Choose a folder', false, progress => invoke<Preview | null>('choose_folder', { progress }),
      plan => plan ? setScreen({ kind: 'preview', plan }) : home())
  }

  function restore(token: string) {
    void run('Checking recovery', true, progress => invoke<Preview>('review_recovery', { progress, receipt: token }),
      plan => setScreen({ kind: 'preview', plan, source: token }))
  }

  async function discard() {
    if (screen.kind !== 'preview' || pending.current) return
    pending.current = true
    try {
      await invoke('discard_preview', { id: screen.plan.id })
      if (screen.source) recovery()
      else home()
    } catch (e) { setScreen({ kind: 'blocked', message: String(e), recovery: !!screen.source }) }
    finally { pending.current = false }
  }

  function confirm(phrase: string, accepted: boolean) {
    if (screen.kind !== 'preview' || !confirming) return
    const { plan, source } = screen
    void run('Verifying the selection', !!source,
      progress => invoke<Outcome>('confirm_preview', { id: plan.id, phrase, accepted, progress }),
      outcome => {
        const token = outcome.receipt
        const saved = updateReceipts(source, token)
        setWarning(saved ? undefined : storeWarning)
        setTokens(old => [...(token ? [token] : []), ...old.filter(t => t !== source && t !== token)])
        setScreen({ kind: 'result', plan, outcome, warning: saved ? undefined : storeWarning })
      })
  }

  return <ThemeProvider>
    <WindowControls settings={() => setSettings(true)} recovery={recovery}
      home={screen.kind === 'home'} busy={screen.kind === 'working'} />
    {screen.kind === 'home' && <FolderSelect choose={choose} recovery={recovery} />}
    {screen.kind === 'recovery' && <Recovery tokens={tokens} warning={warning} home={home} restore={restore} />}
    {screen.kind === 'preview' && <>
      <PreviewScreen plan={screen.plan} cancel={discard} confirm={() => setConfirming(true)} />
      {confirming && <ConfirmationModal plan={screen.plan} cancel={() => setConfirming(false)} confirm={confirm} />}
    </>}
    {screen.kind === 'working' && <ExecutionScreen progress={screen.progress}
      stop={() => { void invoke('stop_current') }} />}
    {screen.kind === 'result' && <Summary plan={screen.plan} outcome={screen.outcome} home={home} restore={restore} warning={screen.warning} />}
    {screen.kind === 'blocked' && <Blocked message={screen.message} recovery={screen.recovery} back={screen.recovery ? recovery : home} />}
    {settings && <Settings close={() => setSettings(false)} />}
  </ThemeProvider>
}

export default App
