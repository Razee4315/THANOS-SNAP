import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUpRight, ArchiveRestore, Ban, Check, CircleAlert, ChevronLeft, ChevronRight,
  File, FileAudio, FileImage, FileText, FolderClosed, LockKeyhole, Search, Table2, X, Minus } from 'lucide-react'
import type { FileItem, Status } from '../types'
import { filterItems, formatSize, statuses } from '../utils'

function FileGlyph({ item }: { item: FileItem }) {
  if (item.reason === 'Folder') return <FolderClosed />
  if (item.reason) return <LockKeyhole />
  const ext = item.name.toLowerCase().split('.').pop() || ''
  if (['jpg','jpeg','heic','webp','png','gif','svg','tiff','avif'].includes(ext)) return <FileImage />
  if (['mp3','wav','flac','ogg','aac'].includes(ext)) return <FileAudio />
  if (['xlsx','csv','xls','tsv'].includes(ext)) return <Table2 />
  if (['txt','doc','docx','pdf','md','rtf'].includes(ext)) return <FileText />
  return <File />
}

const glyphs = { move: ArrowUpRight, moved: ArrowUpRight, keep: Check, kept: Check,
  skipped: Ban, restore: ArchiveRestore, restored: Check, failed: CircleAlert, unattempted: Minus }

const pageSize = 60
export default function Inventory({ items }: { items: FileItem[] }) {
  const [status, setStatus] = useState<Status | 'all'>('all')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState(false)
  const [page, setPage] = useState(0)
  const field = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const counts = useMemo(() => {
    const totals = new Map<Status | 'all', number>([['all', items.length]])
    for (const item of items) totals.set(item.status, (totals.get(item.status) || 0) + 1)
    return Array.from(totals)
  }, [items])
  const shown = useMemo(() => filterItems(items, status, query), [items, status, query])
  const start = page * pageSize
  useEffect(() => { list.current?.scrollTo(0, 0) }, [page, query, status])
  useEffect(() => {
    if (search) field.current?.focus()
  }, [search])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'Escape' && search) {
        e.preventDefault()
        clearSearch()
      } else if (e.ctrlKey && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        setSearch(true)
        field.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [search])
  function clearSearch() {
    setSearch(false)
    setQuery('')
    setPage(0)
    toggle.current?.focus()
  }
  return <>
    <div className="filter-bar">
      <div className="filters" aria-label="Filter files" role="group">
        {counts.length <= 2 ? <span className="single-count">{items.length} {items.length === 1 ? 'item' : 'items'}</span>
          : counts.map(([key, count]) => <button key={key}
          className="bare filter" aria-pressed={key === status} onClick={() => { setStatus(key); setPage(0) }}>
          {key === 'all' ? 'All' : statuses[key]} <span>{count}</span>
        </button>)}
      </div>
      {items.length > 0 && <button ref={toggle} className="bare icon" title="Search files (Ctrl+F)" aria-label="Search files"
        aria-expanded={search} onClick={() => search ? clearSearch() : setSearch(true)}><Search size={17} /></button>}
    </div>
    {search && <div className="search">
      <input ref={field} type="text" placeholder="Search filenames" aria-label="Search filenames"
        value={query}
        onChange={e => { setPage(0); setQuery(e.currentTarget.value) }} />
      <span role="status">{shown.length} found</span>
      <button className="bare icon" aria-label="Close search" onClick={clearSearch}><X size={16} /></button>
    </div>}
    {shown.length > 0 ? <ul ref={list} className="files" tabIndex={0} aria-label="File list">
      {shown.slice(start, start + pageSize).map(item => {
        const Glyph = glyphs[item.status]
        return <li key={item.name} className={`file-row ${item.status}`}>
          <div className="file-name"><FileGlyph item={item} /><bdi>{item.name}</bdi></div>
          <span className="meta">{item.reason || formatSize(item.size)}</span>
          <span className="file-status"><Glyph />{statuses[item.status]}</span>
        </li>
      })}
    </ul> : <div className="empty-list">
      {items.length ? <><Search /><h2>No matching files</h2><p>Try another name or filter.</p></> :
        <><FolderClosed /><h2>This folder is empty</h2><p>Choose a folder with at least two eligible files.</p></>}
    </div>}
    {shown.length > pageSize && <div className="pagination">
      <span aria-live="polite">{start + 1}–{Math.min(start + pageSize, shown.length)} of {shown.length}</span>
      <button className="bare icon" aria-label="Previous page" disabled={!page} onClick={() => setPage(page - 1)}><ChevronLeft /></button>
      <button className="bare icon" aria-label="Next page" disabled={start + pageSize >= shown.length}
        onClick={() => setPage(page + 1)}><ChevronRight /></button>
    </div>}
  </>
}
