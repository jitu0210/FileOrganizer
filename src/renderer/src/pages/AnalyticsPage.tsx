import { useAppStore } from '../store/appStore'

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export default function AnalyticsPage() {
  const { scanResults, setCurrentPage } = useAppStore()

  if (scanResults.length === 0) {
    return (
      <div className="flex-1 overflow-auto bg-paper-50 flex items-center justify-center">
        <div className="text-center">
          <div className="font-sans text-[13px] text-ink-500 mb-3">No data yet. Run a scan first.</div>
          <button onClick={() => setCurrentPage('scan')} className="font-sans text-[12px] uppercase tracking-wider text-ink-900 border-b border-ink-900 hover:text-ink-600 transition-colors">
            Go to Scan →
          </button>
        </div>
      </div>
    )
  }

  const totalSize = scanResults.reduce((a, f) => a + f.size, 0)

  const byCategory = scanResults.reduce<Record<string, { count: number; size: number }>>((acc, f) => {
    if (!acc[f.category]) acc[f.category] = { count: 0, size: 0 }
    acc[f.category].count++
    acc[f.category].size += f.size
    return acc
  }, {})

  const sortedCategories = Object.entries(byCategory).sort(([, a], [, b]) => b.size - a.size)
  const largest = [...scanResults].sort((a, b) => b.size - a.size).slice(0, 10)

  return (
    <div className="flex-1 overflow-auto bg-paper-50">
      {/* Header */}
      <div className="border-b border-ink-200 px-10 py-8">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Insights</div>
        <h1 className="font-serif text-3xl font-medium text-ink-900">Storage Analytics</h1>
        <p className="font-sans text-[13px] text-ink-500 mt-1">Breakdown of your scanned files.</p>
      </div>

      <div className="px-10 py-8 max-w-2xl space-y-6">
        {/* Top stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-paper-0 border border-ink-200 px-6 py-5">
            <div className="font-serif text-4xl font-medium text-ink-900">{scanResults.length.toLocaleString()}</div>
            <div className="font-sans text-[11px] uppercase tracking-[0.08em] text-ink-500 mt-1">Total files</div>
          </div>
          <div className="bg-paper-0 border border-ink-200 px-6 py-5">
            <div className="font-serif text-4xl font-medium text-ink-900">{formatSize(totalSize)}</div>
            <div className="font-sans text-[11px] uppercase tracking-[0.08em] text-ink-500 mt-1">Total size</div>
          </div>
        </div>

        {/* By category */}
        <div className="bg-paper-0 border border-ink-200">
          <div className="px-5 py-4 border-b border-ink-100 bg-paper-100">
            <span className="font-sans text-[11px] uppercase tracking-[0.08em] font-medium text-ink-700">By category</span>
          </div>
          <div className="px-5 py-5 space-y-5">
            {sortedCategories.map(([cat, { count, size }]) => {
              const pct = totalSize > 0 ? (size / totalSize) * 100 : 0
              return (
                <div key={cat}>
                  <div className="flex justify-between font-sans text-[12px] text-ink-600 mb-2">
                    <span>{cat}</span>
                    <span>{count.toLocaleString()} · {formatSize(size)}</span>
                  </div>
                  <div className="w-full bg-paper-200 h-[3px]">
                    <div className="bg-ink-900 h-full transition-all duration-300" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Largest files */}
        <div className="bg-paper-0 border border-ink-200">
          <div className="px-5 py-4 border-b border-ink-100 bg-paper-100">
            <span className="font-sans text-[11px] uppercase tracking-[0.08em] font-medium text-ink-700">Largest files</span>
          </div>
          <div className="divide-y divide-ink-100">
            {largest.map((f, i) => (
              <div key={f.path} className="px-5 py-3 flex items-center gap-3">
                <span className="font-sans text-[11px] text-ink-300 w-5 flex-shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-sans text-[13px] text-ink-900 truncate">{f.name}</div>
                  <div className="font-sans text-[11px] text-ink-400 truncate">{f.path}</div>
                </div>
                <div className="font-sans text-[12px] text-ink-700 flex-shrink-0">{formatSize(f.size)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
