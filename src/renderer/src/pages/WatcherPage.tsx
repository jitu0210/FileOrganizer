import { useState, useEffect, useRef } from 'react'
import { FolderOpen, X, Radio, StopCircle } from 'lucide-react'

interface WatchEvent { time: string; file: string; category: string; action: string }

const MODES = ['type', 'extension', 'date', 'month', 'year', 'size']

export default function WatcherPage() {
  const [active, setActive] = useState(false)
  const [folders, setFolders] = useState<string[]>([])
  const [targetRoot, setTargetRoot] = useState('')
  const [mode, setMode] = useState('type')
  const [log, setLog] = useState<WatchEvent[]>([])
  const [activeFolders, setActiveFolders] = useState<string[]>([])
  const [activeMode, setActiveMode] = useState('')
  const removeRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    window.api.watcher.status().then(s => {
      setActive(s.active)
      setLog(s.log)
    })
    return () => { removeRef.current?.() }
  }, [])

  async function pickFolder() {
    const picked = await window.api.dialog.selectFolder()
    if (picked.length > 0) setFolders(prev => [...new Set([...prev, ...picked])])
  }

  async function pickTarget() {
    const picked = await window.api.dialog.selectFolder()
    if (picked[0]) setTargetRoot(picked[0])
  }

  async function startWatching() {
    if (folders.length === 0 || !targetRoot) return
    removeRef.current = window.api.watcher.onEvent(e => setLog(prev => [e, ...prev].slice(0, 100)))
    await window.api.watcher.start(folders, targetRoot, mode)
    setActive(true)
    setActiveFolders(folders)
    setActiveMode(mode)
  }

  async function stopWatching() {
    removeRef.current?.()
    await window.api.watcher.stop()
    setActive(false)
  }

  const inputCls = 'bg-paper-100 border border-ink-200 px-3 py-2 font-sans text-[13px] text-ink-900 focus:outline-none focus:border-ink-900 transition-colors'

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      <div className="border-b border-ink-200 px-10 py-8 flex items-start justify-between">
        <div>
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Automation</div>
          <h1 className="font-serif text-3xl font-medium text-ink-900">Watch Folder</h1>
          <p className="font-sans text-[13px] text-ink-500 mt-1">Monitor folders and auto-organize new files as they arrive.</p>
        </div>
        <div className={`flex items-center gap-2 font-sans text-[11px] tracking-[0.06em] uppercase px-3 py-1.5 rounded-full border ${active ? 'border-ink-900 text-ink-900 bg-paper-100' : 'border-ink-300 text-ink-400'}`}>
          <Radio size={11} className={active ? 'animate-pulse' : ''} />
          {active ? 'Watching' : 'Inactive'}
        </div>
      </div>

      <div className="px-10 py-8 max-w-2xl space-y-5">
        {!active ? (
          <>
            {/* Folder picker */}
            <div className="bg-paper-0 border border-ink-200">
              <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100">
                <span className="font-sans text-[11px] uppercase tracking-[0.08em] font-medium text-ink-700">Folders to watch</span>
                <button onClick={pickFolder} className="flex items-center gap-1.5 bg-ink-900 text-paper-50 font-sans text-[12px] px-3 py-1.5 hover:bg-ink-800 transition-colors">
                  <FolderOpen size={12} /> Add folder
                </button>
              </div>
              {folders.length === 0 ? (
                <div className="m-4 border border-dashed border-ink-300 py-6 text-center font-sans text-[12px] text-ink-400">No folders selected</div>
              ) : (
                <div className="divide-y divide-ink-100">
                  {folders.map(f => (
                    <div key={f} className="flex items-center gap-3 px-5 py-3">
                      <FolderOpen size={13} strokeWidth={1.5} className="text-ink-400 shrink-0" />
                      <span className="font-sans text-[13px] text-ink-700 flex-1 truncate">{f}</span>
                      <button onClick={() => setFolders(p => p.filter(x => x !== f))} className="text-ink-300 hover:text-ink-900 transition-colors"><X size={13} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Target + mode */}
            <div className="bg-paper-0 border border-ink-200 p-5 space-y-4">
              <div>
                <label className="font-sans text-[10px] uppercase tracking-[0.1em] text-ink-500 block mb-1.5">Organize into</label>
                <div className="flex gap-2">
                  <input className={`${inputCls} flex-1`} value={targetRoot} onChange={e => setTargetRoot(e.target.value)} placeholder="Destination root folder" />
                  <button onClick={pickTarget} className="flex items-center gap-1.5 border border-ink-200 text-ink-700 font-sans text-[12px] px-3 py-2 hover:border-ink-900 transition-colors">
                    <FolderOpen size={12} /> Browse
                  </button>
                </div>
              </div>
              <div>
                <label className="font-sans text-[10px] uppercase tracking-[0.1em] text-ink-500 block mb-1.5">Organization mode</label>
                <select className={`${inputCls} w-full`} value={mode} onChange={e => setMode(e.target.value)}>
                  {MODES.map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                </select>
              </div>
            </div>

            <button
              onClick={startWatching}
              disabled={folders.length === 0 || !targetRoot}
              className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-ink-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <Radio size={13} /> Start watching
            </button>
          </>
        ) : (
          <div className="space-y-4">
            <div className="bg-paper-0 border border-ink-200 p-5">
              <div className="font-sans text-[11px] uppercase tracking-[0.08em] text-ink-500 mb-3">Currently watching</div>
              <div className="space-y-1 mb-3">
                {activeFolders.map(f => (
                  <div key={f} className="flex items-center gap-2 font-sans text-[13px] text-ink-700">
                    <FolderOpen size={12} strokeWidth={1.5} className="text-ink-400" /> {f}
                  </div>
                ))}
              </div>
              <div className="font-sans text-[12px] text-ink-500">Mode: <span className="text-ink-900">{activeMode}</span></div>
            </div>
            <button onClick={stopWatching} className="flex items-center gap-2 border border-ink-900 text-ink-900 font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-paper-100 transition-colors">
              <StopCircle size={13} /> Stop watching
            </button>
          </div>
        )}

        {/* Activity log */}
        <div className="bg-paper-0 border border-ink-200">
          <div className="px-5 py-4 border-b border-ink-100 bg-paper-100">
            <span className="font-sans text-[11px] uppercase tracking-[0.08em] font-medium text-ink-700">Activity log</span>
          </div>
          {log.length === 0 ? (
            <div className="px-5 py-8 text-center font-sans text-[12px] text-ink-400">No activity yet. Files moved here will appear below.</div>
          ) : (
            <div className="divide-y divide-ink-100 max-h-72 overflow-auto">
              {log.map((e, i) => (
                <div key={i} className="px-5 py-2.5 grid grid-cols-[60px_1fr_90px_1fr] gap-3 items-start">
                  <span className="font-sans text-[11px] text-ink-400">{e.time}</span>
                  <span className="font-sans text-[12px] text-ink-900 truncate">{e.file}</span>
                  <span className="font-sans text-[10px] tracking-[0.06em] uppercase border border-ink-200 px-2 py-0.5 text-ink-500 rounded-full text-center">{e.category}</span>
                  <span className="font-sans text-[11px] text-ink-500 truncate">{e.action}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
