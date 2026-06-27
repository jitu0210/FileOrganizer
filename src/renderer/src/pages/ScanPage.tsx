import { useState, useRef } from 'react'
import { FolderOpen, X, Play, CheckCircle, ArrowRight } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import ProgressBar from '../components/ProgressBar'

export default function ScanPage() {
  const { setScanResults, setCurrentPage, setIsScanning, isScanning } = useAppStore()
  const [folders, setFolders] = useState<string[]>([])
  const [includeHidden, setIncludeHidden] = useState(false)
  const [progress, setProgress] = useState(0)
  const [currentFile, setCurrentFile] = useState('')
  const [done, setDone] = useState(false)
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({})
  const removeRef = useRef<(() => void) | null>(null)

  async function pickFolders() {
    const picked = await window.api.dialog.selectFolder()
    if (picked.length > 0) setFolders((prev) => [...new Set([...prev, ...picked])])
  }

  function removeFolder(f: string) { setFolders((prev) => prev.filter((x) => x !== f)) }

  async function startScan() {
    if (folders.length === 0) return
    setIsScanning(true); setDone(false); setProgress(0); setCategoryCounts({})
    removeRef.current = window.api.scan.onProgress(({ scanned, current }) => {
      setProgress(scanned); setCurrentFile(current)
    })
    const res = await window.api.scan.start(folders, { includeHidden })
    removeRef.current?.()
    if (res.ok) {
      setScanResults(res.data, folders)
      const counts: Record<string, number> = {}
      for (const f of res.data) counts[f.category] = (counts[f.category] || 0) + 1
      setCategoryCounts(counts)
      setDone(true)
    }
    setIsScanning(false)
  }

  const totalFiles = Object.values(categoryCounts).reduce((a, b) => a + b, 0)

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      {/* Header */}
      <div className="border-b border-ink-200 px-10 py-8">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Step 01</div>
        <h1 className="font-serif text-3xl font-medium text-ink-900">Scan PC</h1>
        <p className="font-sans text-[13px] text-ink-500 mt-1">Select folders to index and categorise.</p>
      </div>

      <div className="px-10 py-8 max-w-2xl space-y-4">
        {/* Folder selector */}
        <div className="bg-paper-0 border border-ink-200">
          <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100">
            <span className="font-sans text-[11px] font-medium text-ink-900 uppercase tracking-[0.08em]">Folders</span>
            <button
              onClick={pickFolders}
              className="flex items-center gap-1.5 font-sans text-[12px] bg-ink-900 text-paper-50 px-3 py-1.5 hover:bg-ink-800 transition-colors duration-100"
            >
              <FolderOpen size={12} /> Add folder
            </button>
          </div>
          {folders.length === 0 ? (
            <div className="m-4 px-5 py-8 text-center border border-dashed border-ink-300">
              <div className="font-sans text-[12px] text-ink-400">No folders selected</div>
            </div>
          ) : (
            <div className="divide-y divide-ink-100">
              {folders.map((f) => (
                <div key={f} className="flex items-center gap-3 px-5 py-3">
                  <FolderOpen size={13} strokeWidth={1.5} className="text-ink-400 shrink-0" />
                  <span className="font-sans text-[13px] text-ink-700 flex-1 truncate">{f}</span>
                  <button onClick={() => removeFolder(f)} className="text-ink-300 hover:text-ink-900 transition-colors">
                    <X size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Options */}
        <div className="bg-paper-0 border border-ink-200 px-5 py-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={includeHidden}
              onChange={(e) => setIncludeHidden(e.target.checked)}
              className="w-3.5 h-3.5 accent-ink-900"
            />
            <span className="font-sans text-[13px] text-ink-700">Include hidden files and folders</span>
          </label>
        </div>

        {/* CTA */}
        <button
          onClick={startScan}
          disabled={isScanning || folders.length === 0}
          className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-ink-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-100"
        >
          <Play size={13} />
          {isScanning ? 'Scanning…' : 'Start scan'}
        </button>

        {/* Progress */}
        {isScanning && (
          <div className="bg-paper-0 border border-ink-200 px-6 py-5">
            <div className="font-serif text-4xl font-medium text-ink-900 mb-1">{progress.toLocaleString()}</div>
            <div className="font-sans text-[11px] uppercase tracking-[0.08em] text-ink-500 mb-3">files scanned</div>
            <div className="font-sans text-[11px] text-ink-400 truncate">{currentFile}</div>
          </div>
        )}

        {/* Results */}
        {done && (
          <div className="bg-paper-0 border border-ink-200">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-ink-100">
              <CheckCircle size={14} strokeWidth={1.5} className="text-ink-900" />
              <span className="font-sans text-[13px] font-medium text-ink-900">
                {totalFiles.toLocaleString()} files indexed
              </span>
            </div>
            <div className="px-5 py-5 space-y-4">
              {Object.entries(categoryCounts).sort(([, a], [, b]) => b - a).map(([cat, count]) => (
                <div key={cat}>
                  <div className="flex justify-between font-sans text-[12px] text-ink-600 mb-1.5">
                    <span>{cat}</span>
                    <span>{count.toLocaleString()}</span>
                  </div>
                  <ProgressBar value={count} max={totalFiles} color="bg-ink-900" />
                </div>
              ))}
            </div>
            <div className="px-5 py-4 border-t border-ink-100">
              <button
                onClick={() => setCurrentPage('preview')}
                className="flex items-center gap-2 font-sans text-[12px] tracking-[0.04em] uppercase bg-ink-900 text-paper-50 px-5 py-2.5 hover:bg-ink-800 transition-colors duration-100"
              >
                Preview organization <ArrowRight size={12} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
