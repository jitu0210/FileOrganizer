import type { FileEntry } from '../store/appStore'

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

interface Props { file: FileEntry }

export default function FileCard({ file }: Props) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 bg-paper-0 border border-ink-200 hover:border-ink-900 transition-colors duration-100">
      <div className="min-w-0 flex-1">
        <div className="font-sans text-[13px] text-ink-900 truncate">{file.name}</div>
        <div className="font-sans text-[11px] text-ink-500 truncate mt-0.5">{file.path}</div>
      </div>
      <div className="font-sans text-[11px] text-ink-400 flex-shrink-0">{formatSize(file.size)}</div>
      <span className="font-sans text-[10px] tracking-[0.06em] uppercase border border-ink-200 px-2 py-0.5 text-ink-600 rounded-full flex-shrink-0">
        {file.category}
      </span>
    </div>
  )
}
