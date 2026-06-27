import { useState } from 'react'
import { FolderOpen, X, Trash2, AlertTriangle } from 'lucide-react'
import { useAppStore } from '../store/appStore'

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export default function ToolsPage() {
  const { scanResults, setCurrentPage } = useAppStore()

  // Empty folder state
  const [folders, setFolders] = useState<string[]>([])
  const [empties, setEmpties] = useState<string[]>([])
  const [scanning, setScanning] = useState(false)
  const [confirmAll, setConfirmAll] = useState(false)
  const [deleted, setDeleted] = useState<Set<string>>(new Set())
  const [errors, setErrors] = useState<Record<string, string>>({})

  async function pickFolder() {
    const picked = await window.api.dialog.selectFolder()
    if (picked.length > 0) setFolders(prev => [...new Set([...prev, ...picked])])
  }

  async function findEmpties() {
    if (folders.length === 0) return
    setScanning(true); setEmpties([]); setDeleted(new Set()); setErrors({}); setConfirmAll(false)
    const res = await window.api.tools.findEmptyFolders(folders)
    setEmpties(res)
    setScanning(false)
  }

  async function deleteFolder(fp: string) {
    const res = await window.api.tools.deleteFolder(fp)
    if (res.ok) setDeleted(prev => new Set([...prev, fp]))
    else setErrors(prev => ({ ...prev, [fp]: res.error || 'Error' }))
  }

  async function deleteAll() {
    for (const fp of empties.filter(f => !deleted.has(f))) await deleteFolder(fp)
    setConfirmAll(false)
  }

  const remaining = empties.filter(f => !deleted.has(f))
  const largest = [...scanResults].sort((a, b) => b.size - a.size).slice(0, 20)

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      <div className="border-b border-ink-200 px-10 py-8">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Utilities</div>
        <h1 className="font-serif text-3xl font-medium text-ink-900">Tools</h1>
        <p className="font-sans text-[13px] text-ink-500 mt-1">Empty folder cleaner and large file finder.</p>
      </div>

      <div className="px-10 py-8 max-w-2xl space-y-10">

        {/* ── Empty Folder Cleaner ── */}
        <div>
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-4">Empty folder cleaner</div>

          <div className="bg-paper-0 border border-ink-200 mb-4">
            <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100">
              <span className="font-sans text-[11px] uppercase tracking-[0.08em] font-medium text-ink-700">Folders to scan</span>
              <button onClick={pickFolder} className="flex items-center gap-1.5 bg-ink-900 text-paper-50 font-sans text-[12px] px-3 py-1.5 hover:bg-ink-800 transition-colors">
                <FolderOpen size={12} /> Add
              </button>
            </div>
            {folders.length === 0 ? (
              <div className="m-4 border border-dashed border-ink-300 py-5 text-center font-sans text-[12px] text-ink-400">No folders selected</div>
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

          <button
            onClick={findEmpties}
            disabled={scanning || folders.length === 0}
            className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-ink-800 disabled:opacity-40 transition-colors mb-4"
          >
            {scanning ? 'Scanning…' : 'Find empty folders'}
          </button>

          {empties.length > 0 && (
            <div className="bg-paper-0 border border-ink-200">
              <div className="px-5 py-3 border-b border-ink-100 bg-paper-100 flex items-center justify-between">
                <span className="font-sans text-[12px] font-medium text-ink-900">{remaining.length} empty folder{remaining.length !== 1 ? 's' : ''} found</span>
                {remaining.length > 0 && (
                  confirmAll ? (
                    <div className="flex items-center gap-2">
                      <span className="font-sans text-[11px] text-ink-600">Delete all {remaining.length}?</span>
                      <button onClick={deleteAll} className="font-sans text-[11px] uppercase tracking-wider bg-ink-900 text-paper-50 px-3 py-1 hover:bg-ink-800 transition-colors">Yes</button>
                      <button onClick={() => setConfirmAll(false)} className="font-sans text-[11px] uppercase tracking-wider border border-ink-200 text-ink-700 px-3 py-1 hover:border-ink-900 transition-colors">No</button>
                    </div>
                  ) : (
                    <button onClick={() => setConfirmAll(true)} className="font-sans text-[11px] uppercase tracking-wider border border-ink-900 text-ink-900 px-3 py-1 hover:bg-ink-900 hover:text-paper-50 transition-colors flex items-center gap-1">
                      <Trash2 size={10} /> Delete all
                    </button>
                  )
                )}
              </div>
              <div className="divide-y divide-ink-100 max-h-60 overflow-auto">
                {empties.map(fp => (
                  <div key={fp} className={`flex items-center gap-3 px-5 py-3 ${deleted.has(fp) ? 'opacity-40' : ''}`}>
                    <span className="font-sans text-[13px] text-ink-700 flex-1 truncate">{fp}</span>
                    {errors[fp] && <span className="font-sans text-[11px] text-ink-400 flex items-center gap-1"><AlertTriangle size={11} />{errors[fp]}</span>}
                    {deleted.has(fp) ? (
                      <span className="font-sans text-[11px] text-ink-400 uppercase tracking-wider">Deleted</span>
                    ) : (
                      <button onClick={() => deleteFolder(fp)} className="flex items-center gap-1 font-sans text-[11px] uppercase tracking-wider border border-ink-900 text-ink-900 px-2.5 py-1 hover:bg-ink-900 hover:text-paper-50 transition-colors flex-shrink-0">
                        <Trash2 size={10} /> Delete
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!scanning && empties.length === 0 && folders.length > 0 && (
            <div className="border border-dashed border-ink-300 px-6 py-6 text-center font-sans text-[12px] text-ink-400">
              Click "Find empty folders" to scan.
            </div>
          )}
        </div>

        {/* ── Large File Finder ── */}
        <div>
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-4">Large file finder</div>
          {scanResults.length === 0 ? (
            <div className="border border-dashed border-ink-300 px-6 py-8 text-center">
              <div className="font-sans text-[13px] text-ink-500 mb-3">No scan results. Run a scan first.</div>
              <button onClick={() => setCurrentPage('scan')} className="font-sans text-[12px] uppercase tracking-wider text-ink-900 border-b border-ink-900 hover:text-ink-600 transition-colors">Go to Scan →</button>
            </div>
          ) : (
            <div className="bg-paper-0 border border-ink-200">
              <div className="px-5 py-3 border-b border-ink-100 bg-paper-100">
                <span className="font-sans text-[11px] uppercase tracking-[0.08em] font-medium text-ink-700">Top 20 largest files</span>
              </div>
              <div className="divide-y divide-ink-100">
                {largest.map((f, i) => (
                  <div key={f.path} className="px-5 py-3 flex items-center gap-3">
                    <span className="font-sans text-[11px] text-ink-300 w-6 flex-shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-sans text-[13px] text-ink-900 truncate">{f.name}</div>
                      <div className="font-sans text-[11px] text-ink-400 truncate">{f.path}</div>
                    </div>
                    <span className="font-sans text-[10px] tracking-[0.06em] uppercase border border-ink-200 px-2 py-0.5 text-ink-500 rounded-full flex-shrink-0">{f.category}</span>
                    <span className="font-sans text-[12px] text-ink-700 flex-shrink-0 w-20 text-right">{formatSize(f.size)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
