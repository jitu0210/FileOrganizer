import { useState, useRef } from 'react'
import { Search, Trash2, SkipForward, CheckCircle } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import ProgressBar from '../components/ProgressBar'

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export default function DuplicatesPage() {
  const { scanResults, setDuplicates, duplicates, setCurrentPage } = useAppStore()
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const removeRef = useRef<(() => void) | null>(null)

  async function findDups() {
    if (scanResults.length === 0) return
    setScanning(true)
    setProgress({ done: 0, total: scanResults.length })
    removeRef.current = window.api.duplicates.onProgress(({ done, total }) => {
      setProgress({ done, total })
    })
    const res = await window.api.duplicates.find(scanResults)
    removeRef.current?.()
    if (res.ok) setDuplicates(res.data)
    setScanning(false)
  }

  async function deleteFile(filePath: string) {
    await window.api.duplicates.delete(filePath)
    setDuplicates(
      duplicates
        .map((g) => ({ ...g, files: g.files.filter((f) => f.path !== filePath) }))
        .filter((g) => g.files.length > 1)
    )
  }

  function dismiss(hash: string) { setDismissed((prev) => new Set([...prev, hash])) }

  const visible = duplicates.filter((g) => !dismissed.has(g.hash))
  const totalWaste = visible.reduce((acc, g) => acc + g.files.slice(1).reduce((a, f) => a + f.size, 0), 0)

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      {/* Header */}
      <div className="border-b border-ink-200 px-10 py-8">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Tools</div>
        <h1 className="font-serif text-3xl font-medium text-ink-900">Duplicate Finder</h1>
        <p className="font-sans text-[13px] text-ink-500 mt-1">Identify exact duplicates via SHA-256 hashing.</p>
      </div>

      <div className="px-10 py-8 max-w-2xl space-y-5">
        {scanResults.length === 0 && (
          <div className="border border-dashed border-ink-300 px-6 py-8 text-center">
            <div className="font-sans text-[13px] text-ink-500 mb-3">Run a scan first to find duplicates.</div>
            <button onClick={() => setCurrentPage('scan')} className="font-sans text-[12px] uppercase tracking-wider text-ink-900 border-b border-ink-900 hover:text-ink-600 transition-colors">
              Go to Scan →
            </button>
          </div>
        )}

        <button
          onClick={findDups}
          disabled={scanning || scanResults.length === 0}
          className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-ink-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-100"
        >
          <Search size={13} />
          {scanning ? 'Analyzing…' : 'Find duplicates'}
        </button>

        {scanning && (
          <div className="bg-paper-0 border border-ink-200 px-6 py-4">
            <ProgressBar value={progress.done} max={progress.total} label={`${progress.done} / ${progress.total} files hashed`} />
          </div>
        )}

        {visible.length > 0 && (
          <div className="bg-paper-100 border border-ink-200 px-5 py-4">
            <div className="font-sans text-[13px] text-ink-800">
              <span className="font-medium">{visible.length} duplicate groups</span> found
              {' '}—{' '}
              <span className="font-medium">{formatSize(totalWaste)}</span> can be freed
            </div>
          </div>
        )}

        {duplicates.length > 0 && visible.length === 0 && (
          <div className="flex items-center gap-2 bg-paper-0 border border-ink-200 px-5 py-4">
            <CheckCircle size={14} strokeWidth={1.5} className="text-ink-700" />
            <span className="font-sans text-[13px] text-ink-700">All duplicate groups resolved</span>
          </div>
        )}

        <div className="space-y-4">
          {visible.map((group) => (
            <div key={group.hash} className="bg-paper-0 border border-ink-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-ink-100 bg-paper-100 flex items-center justify-between">
                <span className="font-sans text-[11px] text-ink-500 font-mono">
                  {group.hash.slice(0, 16)}…
                </span>
                <button
                  onClick={() => dismiss(group.hash)}
                  className="flex items-center gap-1 font-sans text-[11px] text-ink-400 hover:text-ink-900 transition-colors"
                >
                  <SkipForward size={11} /> Ignore
                </button>
              </div>
              <div className="divide-y divide-ink-100">
                {group.files.map((file, i) => (
                  <div key={file.path} className="px-5 py-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-sans text-[13px] text-ink-900 truncate">{file.name}</div>
                      <div className="font-sans text-[11px] text-ink-500 truncate">{file.path}</div>
                    </div>
                    <div className="font-sans text-[11px] text-ink-400 flex-shrink-0">{formatSize(file.size)}</div>
                    {i === 0 ? (
                      <span className="font-sans text-[10px] tracking-[0.06em] uppercase border border-ink-200 px-2 py-0.5 text-ink-600 rounded-full flex-shrink-0">
                        original
                      </span>
                    ) : (
                      <button
                        onClick={() => deleteFile(file.path)}
                        className="flex items-center gap-1 font-sans text-[11px] tracking-[0.04em] uppercase border border-ink-900 text-ink-900 px-2.5 py-1 hover:bg-ink-900 hover:text-paper-50 transition-colors duration-100 flex-shrink-0"
                      >
                        <Trash2 size={10} /> Delete
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
