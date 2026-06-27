import { useState } from 'react'
import { Wand2, CheckCircle, XCircle } from 'lucide-react'
import { useAppStore } from '../store/appStore'

interface Proposal { original: { path: string; name: string }; suggested: string; reason: string }
interface Result { originalPath: string; newPath: string; status: string; error?: string }

export default function RenamePage() {
  const { scanResults, setCurrentPage } = useAppStore()
  const [proposals, setProposals] = useState<Proposal[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<Result[]>([])
  const [done, setDone] = useState(false)

  async function analyse() {
    if (scanResults.length === 0) return
    setLoading(true); setDone(false); setResults([])
    const res = await window.api.rename.propose(scanResults)
    setProposals(res)
    setSelected(new Set(res.map((p: Proposal) => p.original.path)))
    setLoading(false)
  }

  function toggleAll() {
    if (selected.size === proposals.length) setSelected(new Set())
    else setSelected(new Set(proposals.map(p => p.original.path)))
  }

  function toggle(path: string) {
    setSelected(prev => {
      const s = new Set(prev)
      s.has(path) ? s.delete(path) : s.add(path)
      return s
    })
  }

  async function apply() {
    const toApply = proposals
      .filter(p => selected.has(p.original.path))
      .map(p => ({ originalPath: p.original.path, suggested: p.suggested }))
    if (toApply.length === 0) return
    const res = await window.api.rename.apply(toApply)
    setResults(res)
    setDone(true)
    setProposals([])
    setSelected(new Set())
  }

  const okCount = results.filter(r => r.status === 'ok').length
  const errCount = results.filter(r => r.status === 'error').length

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      <div className="border-b border-ink-200 px-10 py-8">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Tools</div>
        <h1 className="font-serif text-3xl font-medium text-ink-900">Smart Rename</h1>
        <p className="font-sans text-[13px] text-ink-500 mt-1">AI-suggested filename improvements based on content patterns and metadata.</p>
      </div>

      <div className="px-10 py-8 max-w-2xl space-y-5">
        {scanResults.length === 0 ? (
          <div className="border border-dashed border-ink-300 px-6 py-8 text-center">
            <div className="font-sans text-[13px] text-ink-500 mb-3">No scan results. Run a scan first.</div>
            <button onClick={() => setCurrentPage('scan')} className="font-sans text-[12px] uppercase tracking-wider text-ink-900 border-b border-ink-900 hover:text-ink-600 transition-colors">
              Go to Scan →
            </button>
          </div>
        ) : (
          <button
            onClick={analyse}
            disabled={loading}
            className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-ink-800 disabled:opacity-40 transition-colors"
          >
            <Wand2 size={13} />
            {loading ? 'Analysing…' : `Analyse ${scanResults.length.toLocaleString()} files`}
          </button>
        )}

        {/* Results after rename */}
        {done && results.length > 0 && (
          <div className="bg-paper-0 border border-ink-200">
            <div className="px-5 py-4 border-b border-ink-100 bg-paper-100 flex items-center gap-4">
              <div className="flex items-center gap-2"><CheckCircle size={13} strokeWidth={1.5} className="text-ink-700" /><span className="font-sans text-[13px] text-ink-900">{okCount} renamed</span></div>
              {errCount > 0 && <div className="flex items-center gap-2"><XCircle size={13} strokeWidth={1.5} className="text-ink-400" /><span className="font-sans text-[13px] text-ink-500">{errCount} errors</span></div>}
            </div>
            <div className="divide-y divide-ink-100 max-h-60 overflow-auto">
              {results.map((r, i) => (
                <div key={i} className="px-5 py-2.5 flex items-center gap-3">
                  {r.status === 'ok' ? <CheckCircle size={12} strokeWidth={1.5} className="text-ink-700 flex-shrink-0" /> : <XCircle size={12} strokeWidth={1.5} className="text-ink-400 flex-shrink-0" />}
                  <span className="font-sans text-[11px] text-ink-600 truncate">{r.newPath}</span>
                  {r.error && <span className="font-sans text-[11px] text-ink-400">{r.error}</span>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Proposals table */}
        {proposals.length === 0 && !loading && !done && scanResults.length > 0 && (
          <div className="border border-dashed border-ink-300 px-6 py-8 text-center">
            <div className="font-sans text-[13px] text-ink-500">Click "Analyse" to generate rename suggestions.</div>
          </div>
        )}

        {proposals.length > 0 && (
          <div className="bg-paper-0 border border-ink-200">
            <div className="px-5 py-3 border-b border-ink-100 bg-paper-100 flex items-center justify-between">
              <span className="font-sans text-[12px] font-medium text-ink-900">{proposals.length} suggestions</span>
              <button onClick={toggleAll} className="font-sans text-[11px] text-ink-700 border-b border-ink-300 hover:border-ink-900 transition-colors">
                {selected.size === proposals.length ? 'Deselect all' : 'Select all'}
              </button>
            </div>
            <div className="divide-y divide-ink-100 max-h-80 overflow-auto">
              {proposals.map((p) => (
                <label key={p.original.path} className="flex items-start gap-3 px-5 py-3 cursor-pointer hover:bg-paper-50">
                  <input type="checkbox" checked={selected.has(p.original.path)} onChange={() => toggle(p.original.path)} className="mt-0.5 w-3.5 h-3.5 accent-ink-900 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-sans text-[12px] text-ink-500 truncate line-through">{p.original.name}</div>
                    <div className="font-sans text-[13px] text-ink-900 truncate">{p.suggested}</div>
                    <div className="font-sans text-[11px] text-ink-400 mt-0.5">{p.reason}</div>
                  </div>
                </label>
              ))}
            </div>
            <div className="px-5 py-3 border-t border-ink-100 bg-paper-100">
              <button
                onClick={apply}
                disabled={selected.size === 0}
                className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-5 py-2.5 hover:bg-ink-800 disabled:opacity-40 transition-colors"
              >
                Rename {selected.size} files
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
