import { useState, useEffect, useRef } from 'react'
import { RotateCcw, ChevronDown, ChevronUp, CheckCircle, XCircle, AlertTriangle, Loader } from 'lucide-react'
import ProgressBar from '../components/ProgressBar'

interface Session {
  session_id: string
  started_at: string
  total: number
  done_count: number
  undone_count: number
  operations: string
}

interface PreviewMove { src: string; dst: string; operation: string }

interface RecoveryResult {
  restored: number
  skipped: number
  errors: { src: string; dst: string; error: string }[]
}

export default function RecoveryPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [preview, setPreview] = useState<Record<string, PreviewMove[]>>({})
  const [loadingPreview, setLoadingPreview] = useState<string | null>(null)
  const [recovering, setRecovering] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<Record<string, RecoveryResult>>({})
  const removeRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    window.api.recovery.sessions().then(setSessions)
  }, [])

  async function toggleExpand(sid: string) {
    if (expanded === sid) { setExpanded(null); return }
    setExpanded(sid)
    if (!preview[sid]) {
      setLoadingPreview(sid)
      const moves = await window.api.recovery.preview(sid)
      setPreview(p => ({ ...p, [sid]: moves }))
      setLoadingPreview(null)
    }
  }

  async function recover(sid: string, total: number) {
    setRecovering(sid); setProgress(0)
    removeRef.current = window.api.recovery.onProgress(({ done }) => setProgress(done))
    const res = await window.api.recovery.execute(sid)
    removeRef.current?.()
    setResults(r => ({ ...r, [sid]: res }))
    setRecovering(null)
    // Refresh session list so counts update
    window.api.recovery.sessions().then(setSessions)
  }

  function fmtDate(iso: string) {
    try { return new Date(iso + 'Z').toLocaleString() } catch { return iso }
  }

  function opsLabel(ops: string) {
    return (ops || 'move').split(',').map((o: string) =>
      o === 'rename' ? 'Smart Rename' : o === 'move' ? 'Organize' : o
    ).join(' + ')
  }

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      <div className="border-b border-ink-200 px-10 py-8">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Safety</div>
        <h1 className="font-serif text-3xl font-medium text-ink-900">File Recovery</h1>
        <p className="font-sans text-[13px] text-ink-500 mt-1">
          Every file operation is logged. Select a session below to preview and restore files to their original locations.
        </p>
      </div>

      <div className="px-10 py-8 max-w-3xl space-y-3">
        {sessions.length === 0 && (
          <div className="border border-dashed border-ink-300 px-6 py-10 text-center">
            <div className="font-sans text-[13px] text-ink-500">No sessions found. Run an organize or rename operation first.</div>
          </div>
        )}

        {sessions.map(s => {
          const isExpanded = expanded === s.session_id
          const isRecovering = recovering === s.session_id
          const result = results[s.session_id]
          const alreadyUndone = s.done_count === 0 && s.undone_count > 0
          const canRecover = s.done_count > 0 && !result && !isRecovering

          return (
            <div key={s.session_id} className="bg-paper-0 border border-ink-200 overflow-hidden">
              {/* Session header */}
              <div className="px-5 py-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="font-sans text-[13px] font-medium text-ink-900">
                      {opsLabel(s.operations)}
                    </span>
                    <span className="font-sans text-[10px] tracking-[0.06em] uppercase border border-ink-200 px-2 py-0.5 text-ink-500 rounded-full">
                      {s.total.toLocaleString()} files
                    </span>
                    {alreadyUndone && (
                      <span className="font-sans text-[10px] tracking-[0.06em] uppercase border border-ink-300 bg-paper-100 px-2 py-0.5 text-ink-400 rounded-full">
                        Already recovered
                      </span>
                    )}
                  </div>
                  <div className="font-sans text-[11px] text-ink-400 mt-0.5">{fmtDate(s.started_at)}</div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {canRecover && (
                    <button
                      onClick={() => recover(s.session_id, s.done_count)}
                      className="flex items-center gap-1.5 font-sans text-[12px] bg-ink-900 text-paper-50 px-4 py-2 hover:bg-ink-800 transition-colors"
                    >
                      <RotateCcw size={12} /> Recover
                    </button>
                  )}
                  <button
                    onClick={() => toggleExpand(s.session_id)}
                    className="p-2 text-ink-400 hover:text-ink-900 transition-colors"
                  >
                    {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>
                </div>
              </div>

              {/* Recovery in progress */}
              {isRecovering && (
                <div className="px-5 pb-4">
                  <ProgressBar value={progress} max={s.done_count} label={`${progress} / ${s.done_count} files restored`} />
                </div>
              )}

              {/* Result */}
              {result && (
                <div className="px-5 pb-4 flex items-center gap-6 border-t border-ink-100 pt-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle size={13} className="text-ink-700" />
                    <span className="font-sans text-[12px] text-ink-900">{result.restored} restored</span>
                  </div>
                  {result.skipped > 0 && (
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={13} className="text-amber-500" />
                      <span className="font-sans text-[12px] text-ink-500">{result.skipped} already missing</span>
                    </div>
                  )}
                  {result.errors.length > 0 && (
                    <div className="flex items-center gap-2">
                      <XCircle size={13} className="text-ink-400" />
                      <span className="font-sans text-[12px] text-ink-500">{result.errors.length} errors</span>
                    </div>
                  )}
                </div>
              )}

              {/* Expanded preview */}
              {isExpanded && (
                <div className="border-t border-ink-100">
                  {loadingPreview === s.session_id ? (
                    <div className="px-5 py-6 flex items-center gap-2 text-ink-400">
                      <Loader size={13} className="animate-spin" />
                      <span className="font-sans text-[12px]">Loading…</span>
                    </div>
                  ) : (
                    <>
                      <div className="px-5 py-2.5 bg-paper-100 border-b border-ink-100">
                        <span className="font-sans text-[10px] uppercase tracking-[0.08em] text-ink-500">
                          Move log — {(preview[s.session_id] || []).length} entries
                        </span>
                      </div>
                      <div className="divide-y divide-ink-100 max-h-64 overflow-auto">
                        {(preview[s.session_id] || []).map((m, i) => (
                          <div key={i} className="px-5 py-2.5 hover:bg-paper-50">
                            <div className="font-sans text-[11px] text-ink-500 truncate">{m.dst}</div>
                            <div className="font-sans text-[11px] text-ink-900 truncate mt-0.5">↩ {m.src}</div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
