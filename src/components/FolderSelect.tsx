import { ArchiveRestore, ArrowRight, FileCheck2, FolderOpen, FolderTree } from 'lucide-react'
import { Orbit } from './Shared'

export default function FolderSelect({ choose, recovery }: { choose: () => void, recovery: () => void }) {
  return <main className="home">
    <section className="hero">
      <div className="hero-copy">
        <h1 tabIndex={-1}>Pick a folder.<br /><span>Preview half.</span></h1>
        <p>Draw a random half of the eligible files, rounded down. You decide whether to move them into local recovery.</p>
        <button className="primary choose" onClick={choose}><FolderOpen />Choose folder<ArrowRight size={18} /></button>
      </div>
      <Orbit />
    </section>
    <section className="rules" aria-label="How it works">
      <div><FolderTree /><h2>Files only</h2><p>Subfolders and their contents stay put.</p></div>
      <div><FileCheck2 /><h2>Review first</h2><p>See every pick and exclusion before confirming.</p></div>
      <div><ArchiveRestore /><h2><button className="rule-link" onClick={recovery}>Local recovery <ArrowRight size={15} /></button></h2>
        <p>Restore files from the same folder. No permanent deletion.</p>
      </div>
    </section>
  </main>
}
