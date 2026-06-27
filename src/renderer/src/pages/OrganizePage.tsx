import { useState, useRef } from 'react'
import { Play, RotateCcw, CheckCircle, XCircle } from 'lucide-react'
import { useAppStore } from '../store/appStore'
import ProgressBar from '../components/ProgressBar'

interface Result { src: string; dst: string; status: 'ok' | 'error'; error?: string }

export default function OrganizePage() {
  const { movePlan, sessionId, setSessionId, setCurrentPage } = useAppStore()
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const [done, setDone] = useState(false)
  const [undoing, setUndoing] = useState(false)
  const removeRef = useRef<(() => void) | null>(null)

  async function execute() {
    if (movePlan.length === 0) return
    setRunning(true); setDone(false); setResults([]); setProgress(0)
    removeRef.current = window.api.organize.onProgress(({ done: d }) => setProgress(d))
    const res = await window.api.organize.execute(movePlan)
    removeRef.current?.()
    if (res.ok) { setSessionId(res.sessionId); setResults(res.results) }
    setRunning(false); setDone(true)
  }

  async function undo() {
    if (!sessionId) return
    setUndoing(true)
    await window.api.organize.undo(sessionId)
    setUndoing(false); setSessionId(null); setResults([]); setDone(false)
  }

  const okCount = results.filter((r) => r.status === 'ok').length
  const errCount = results.filter((r) => r.status === 'error').length

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      {/* Header */}
      <div className="border-b border-ink-200 px-10 py-8">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Step 03</div>
        <h1 className="font-serif text-3xl font-medium text-ink-900">Organize</h1>
        <p className="font-sans text-[13px] text-ink-500 mt-1">Execute the move plan. Every action is logged and reversible.</p>
      </div>

      <div className="px-10 py-8 max-w-2xl space-y-4">
        {movePlan.length === 0 ? (
          <div className="border border-dashed border-ink-300 px-6 py-8 text-center">
            <div className="font-sans text-[13px] text-ink-500 mb-3">No move plan. Generate a preview first.</div>
            <button onClick={() => setCurrentPage('preview')} className="font-sans text-[12px] uppercase tracking-wider text-ink-900 border-b border-ink-900 hover:text-ink-600 transition-colors">
              Go to Preview →
            </button>
          </div>
        ) : (
          <>
            {/* Plan summary */}
            <div className="bg-paper-0 border border-ink-200 px-6 py-5">
              <div className="font-serif text-4xl font-medium text-ink-900 mb-1">{movePlan.length.toLocaleString()}</div>
              <div className="font-sans text-[11px] uppercase tracking-[0.08em] text-ink-500">files in plan</div>
              {sessionId && (
                <div className="mt-3 font-sans text-[10px] text-ink-400 font-mono">Session: {sessionId}</div>
              )}
            </div>

            {/* Progress */}
            {running && (
              <div className="bg-paper-0 border border-ink-200 px-6 py-4">
                <ProgressBar value={progress} max={movePlan.length} label={`${progress} / ${movePlan.length} files moved`} />
              </div>
            )}

            {/* Actions */}
            {!done ? (
              <button
                onClick={execute}
                disabled={running}
                className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-ink-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-100"
              >
                <Play size={13} />
                {running ? 'Organizing…' : 'Start organization'}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="bg-paper-0 border border-ink-200 px-5 py-4 flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <CheckCircle size={14} strokeWidth={1.5} className="text-ink-900" />
                    <span className="font-sans text-[13px] text-ink-900">{okCount} moved</span>
                  </div>
                  {errCount > 0 && (
                    <div className="flex items-center gap-2">
                      <XCircle size={14} strokeWidth={1.5} className="text-ink-500" />
                      <span className="font-sans text-[13px] text-ink-500">{errCount} errors</span>
                    </div>
                  )}
                </div>
                <button
                  onClick={undo}
                  disabled={undoing || !sessionId}
                  className="flex items-center gap-2 border border-ink-900 text-ink-900 bg-transparent font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-paper-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-100"
                >
                  <RotateCcw size={13} />
                  {undoing ? 'Undoing…' : 'Undo this session'}
                </button>
              </div>
            )}

            {/* Result log */}
            {results.length > 0 && (
              <div className="bg-paper-0 border border-ink-200 overflow-hidden">
                <div className="px-5 py-3 border-b border-ink-100 bg-paper-100">
                  <span className="font-sans text-[11px] uppercase tracking-[0.08em] font-medium text-ink-700">Move log</span>
                </div>
                <div className="divide-y divide-ink-100 max-h-60 overflow-auto">
                  {results.slice(-100).map((r, i) => (
                    <div key={i} className="px-5 py-2.5 flex items-center gap-3">
                      {r.status === 'ok'
                        ? <CheckCircle size={12} strokeWidth={1.5} className="text-ink-700 flex-shrink-0" />
                        : <XCircle size={12} strokeWidth={1.5} className="text-ink-400 flex-shrink-0" />
                      }
                      <div className="min-w-0">
                        <div className="font-sans text-[11px] text-ink-600 truncate">{r.dst}</div>
                        {r.error && <div className="font-sans text-[11px] text-ink-400">{r.error}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
