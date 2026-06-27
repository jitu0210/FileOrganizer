import { useState, useEffect } from 'react'
import { FolderOpen, Eye, ChevronRight, ChevronLeft, ArrowRight, AlertTriangle } from 'lucide-react'
import { useAppStore } from '../store/appStore'

const ORG_MODES = [
  { id: 'type',      label: 'By Type',        desc: 'Documents, Images, Videos…' },
  { id: 'extension', label: 'By Extension',   desc: 'PDF, PNG, MP4…' },
  { id: 'date',      label: 'By Date',        desc: '2026 / June / …' },
  { id: 'month',     label: 'By Month',       desc: 'January, February…' },
  { id: 'year',      label: 'By Year',        desc: '2023, 2024, 2025…' },
  { id: 'size',      label: 'By Size',        desc: 'Small, Medium, Large…' },
  { id: 'content',   label: 'By Content (AI)', desc: 'AI predicts from filename' },
] as const

const PAGE_SIZE = 50

export default function PreviewPage() {
  const { scanResults, scanFolders, movePlan, setMovePlan, setCurrentPage } = useAppStore()
  const [mode, setMode] = useState<string>('type')
  const [targetRoot, setTargetRoot] = useState('')
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(0)

  // Auto-populate targetRoot with the first scanned folder so user doesn't accidentally pick wrong folder
  useEffect(() => {
    if (scanFolders.length > 0 && !targetRoot) {
      setTargetRoot(scanFolders[0])
    }
  }, [scanFolders])

  // Warn if the selected targetRoot is not one of the scanned folders
  const targetMismatch = targetRoot !== '' && scanFolders.length > 0 && !scanFolders.includes(targetRoot)

  // Count how many scanned files actually live inside the chosen targetRoot
  const filesInTarget = scanResults.filter(f =>
    f.path.toLowerCase().startsWith(
      (targetRoot.endsWith('\\') || targetRoot.endsWith('/') ? targetRoot : targetRoot + '\\').toLowerCase()
    )
  ).length

  const noFilesInTarget = targetRoot !== '' && scanResults.length > 0 && filesInTarget === 0

  async function pickTarget() {
    const folders = await window.api.dialog.selectFolder()
    if (folders[0]) setTargetRoot(folders[0])
  }

  async function generatePlan() {
    if (!targetRoot || scanResults.length === 0) return
    setLoading(true)
    const res = await window.api.organize.plan(scanResults, mode, targetRoot)
    if (res.ok) { setMovePlan(res.data); setPage(0) }
    setLoading(false)
  }

  const totalPages = Math.ceil(movePlan.length / PAGE_SIZE)
  const pageSlice = movePlan.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      {/* Header */}
      <div className="border-b border-ink-200 px-10 py-8">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Step 02</div>
        <h1 className="font-serif text-3xl font-medium text-ink-900">Preview & Organize</h1>
        <p className="font-sans text-[13px] text-ink-500 mt-1">Choose a mode, inspect the plan, then confirm.</p>
      </div>

      <div className="px-10 py-8 max-w-3xl space-y-5">
        {/* No scan warning */}
        {scanResults.length === 0 && (
          <div className="border border-dashed border-ink-300 px-6 py-8 text-center">
            <div className="font-sans text-[13px] text-ink-500 mb-3">No scan results yet. Run a scan first.</div>
            <button onClick={() => setCurrentPage('scan')} className="font-sans text-[12px] uppercase tracking-wider text-ink-900 border-b border-ink-900 hover:text-ink-600 transition-colors">
              Go to Scan →
            </button>
          </div>
        )}

        {/* Mode selector */}
        <div>
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-3">Organization mode</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ORG_MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={[
                  'p-3 border text-left transition-colors duration-100',
                  mode === m.id
                    ? 'border-ink-900 bg-paper-100'
                    : 'border-ink-200 bg-paper-0 hover:border-ink-600',
                ].join(' ')}
              >
                <div className="font-sans text-[12px] font-medium text-ink-900">{m.label}</div>
                <div className="font-sans text-[11px] text-ink-500 mt-0.5">{m.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Destination */}
        <div>
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-1.5">
            Folder to organize
          </div>
          <div className="font-sans text-[11px] text-ink-400 mb-2">
            This must be the same folder you scanned. Files inside it will be sorted into subfolders.
          </div>
          <div className="bg-paper-0 border border-ink-200 flex items-center gap-3 px-4 py-3">
            <div className="flex-1 font-sans text-[13px] text-ink-500 truncate">
              {targetRoot || 'No folder selected'}
            </div>
            <button
              onClick={pickTarget}
              className="flex items-center gap-1.5 font-sans text-[12px] border border-ink-200 text-ink-700 px-3 py-1.5 hover:border-ink-900 transition-colors duration-100"
            >
              <FolderOpen size={12} /> Browse
            </button>
          </div>

          {/* Mismatch warning — shown when user picks a folder different from what was scanned */}
          {targetMismatch && (
            <div className="mt-2 flex items-start gap-2 bg-amber-50 border border-amber-300 px-4 py-3">
              <AlertTriangle size={14} className="text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <div className="font-sans text-[12px] font-medium text-amber-800">Folder mismatch</div>
                <div className="font-sans text-[11px] text-amber-700 mt-0.5">
                  You scanned <strong>{scanFolders.join(', ')}</strong> but selected a different folder.
                  Only files already inside the selected folder will be organized — files in your scanned folder will not be touched.
                </div>
                <button
                  onClick={() => setTargetRoot(scanFolders[0])}
                  className="mt-1.5 font-sans text-[11px] text-amber-900 underline underline-offset-2"
                >
                  Use scanned folder instead
                </button>
              </div>
            </div>
          )}

          {/* Empty-target warning — selected folder has none of the scanned files */}
          {noFilesInTarget && !targetMismatch && (
            <div className="mt-2 flex items-start gap-2 bg-red-50 border border-red-300 px-4 py-3">
              <AlertTriangle size={14} className="text-red-600 mt-0.5 flex-shrink-0" />
              <div className="font-sans text-[12px] text-red-800">
                None of the {scanResults.length.toLocaleString()} scanned files live inside this folder.
                The plan will be empty — nothing will be moved.
              </div>
            </div>
          )}

          {/* File count confirmation */}
          {targetRoot && filesInTarget > 0 && (
            <div className="mt-1.5 font-sans text-[11px] text-ink-500">
              {filesInTarget.toLocaleString()} of {scanResults.length.toLocaleString()} scanned files are inside this folder and will be organized.
            </div>
          )}
        </div>

        {/* Generate CTA */}
        <button
          onClick={generatePlan}
          disabled={loading || !targetRoot || scanResults.length === 0}
          className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.05em] uppercase px-6 py-3 hover:bg-ink-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-100"
        >
          <Eye size={13} />
          {loading ? 'Generating preview…' : 'Generate preview'}
        </button>

        {/* Plan table */}
        {movePlan.length > 0 && (
          <div className="bg-paper-0 border border-ink-200 overflow-hidden">
            <div className="px-5 py-3 border-b border-ink-100 bg-paper-100 flex items-center justify-between">
              <span className="font-sans text-[12px] font-medium text-ink-900">
                {movePlan.length.toLocaleString()} files to move
              </span>
              <span className="font-sans text-[11px] text-ink-400">
                Page {page + 1} / {totalPages}
              </span>
            </div>
            <div className="divide-y divide-ink-100 max-h-80 overflow-auto">
              {pageSlice.map((plan, i) => (
                <div key={i} className="px-5 py-2.5 flex gap-3 items-start hover:bg-paper-50">
                  <div className="flex-1 min-w-0">
                    <div className="font-sans text-[11px] text-ink-500 truncate">{plan.src}</div>
                    <div className="font-sans text-[11px] text-ink-900 truncate mt-0.5">→ {plan.dst}</div>
                  </div>
                  <span className="font-sans text-[10px] tracking-[0.06em] uppercase border border-ink-200 px-2 py-0.5 text-ink-500 rounded-full flex-shrink-0">
                    {plan.category}
                  </span>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 border-t border-ink-100 bg-paper-100 flex items-center justify-between">
              <div className="flex gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                  className="p-1.5 text-ink-500 hover:text-ink-900 disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page >= totalPages - 1}
                  className="p-1.5 text-ink-500 hover:text-ink-900 disabled:opacity-30 transition-colors"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
              <button
                onClick={() => setCurrentPage('organize')}
                className="flex items-center gap-2 bg-ink-900 text-paper-50 font-sans text-[12px] tracking-[0.04em] uppercase px-4 py-2 hover:bg-ink-800 transition-colors duration-100"
              >
                Organize now <ArrowRight size={12} />
              </button>
            </div>
          </div>
        )}

        {/* Empty plan after generation */}
        {movePlan.length === 0 && !loading && targetRoot && scanResults.length > 0 && (
          <div className="border border-dashed border-ink-300 px-6 py-6 text-center">
            <div className="font-sans text-[13px] text-ink-500">
              No files need to be moved — everything is already organized, or the selected folder contains no scanned files.
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
