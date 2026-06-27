import { Search, Copy, FolderOpen, ArrowRight, BarChart2, Eye, RotateCcw, Shield, Cpu, Lock } from 'lucide-react'
import { useAppStore } from '../store/appStore'

const ACTIONS = [
  { id: 'scan' as const,       label: 'Scan PC',         desc: 'Select folders and analyse what\'s inside.',   icon: Search },
  { id: 'duplicates' as const, label: 'Find Duplicates', desc: 'Detect and remove redundant files.',           icon: Copy },
  { id: 'analytics' as const,  label: 'Storage Report',  desc: 'Visualise disk usage by category.',            icon: BarChart2 },
]

const HOW_IT_WORKS = [
  {
    step: '01',
    label: 'Scan',
    desc: 'Select any folder — Desktop, Downloads, Documents, or an entire drive. FileOrganizer recursively walks every subfolder, reads file metadata, and builds a complete manifest in seconds. System folders and hidden files are excluded by default.',
  },
  {
    step: '02',
    label: 'Preview',
    desc: 'Choose how you want files organised — by type, extension, date, size, or AI-predicted content. FileOrganizer generates a full move plan and shows you every single src → destination path before a single file is touched. Nothing moves until you say so.',
  },
  {
    step: '03',
    label: 'Organize',
    desc: 'Confirm the plan and FileOrganizer executes each move, logging every action to a local database. The entire session is reversible with one click — even after you restart the app. Your original folder structure is never permanently altered without your consent.',
  },
]

const TRUST_PILLARS = [
  {
    icon: Eye,
    label: 'Always preview first',
    desc: 'Every proposed change is shown to you in full before execution. You approve the plan — FileOrganizer never moves files silently.',
  },
  {
    icon: RotateCcw,
    label: 'Full undo, always',
    desc: 'Every file move is logged to a local SQLite database. One click restores your original structure, even days later after a restart.',
  },
  {
    icon: Lock,
    label: 'Stays on your machine',
    desc: 'FileOrganizer runs entirely offline. No files, filenames, or metadata are uploaded to any server. Your data never leaves your device.',
  },
  {
    icon: Shield,
    label: 'Zero data loss',
    desc: 'Files are moved, not deleted. Duplicate detection flags files for your review — nothing is automatically discarded without your explicit approval.',
  },
  {
    icon: Cpu,
    label: 'AI runs locally',
    desc: 'Content-based classification uses on-device models. There is no cloud API call, no latency, and no subscription required to use AI features.',
  },
  {
    icon: FolderOpen,
    label: 'Non-destructive by design',
    desc: 'System folders, OS files, and application directories are ignored automatically. FileOrganizer only touches what you explicitly select.',
  },
]

const WHAT_IT_ORGANISES = [
  { label: 'Documents',    detail: 'PDF, DOCX, PPTX, XLSX, TXT, ODP and more' },
  { label: 'Images',       detail: 'JPG, PNG, HEIC, RAW, SVG, GIF, WEBP' },
  { label: 'Videos',       detail: 'MP4, MKV, MOV, AVI, WEBM, FLV' },
  { label: 'Music',        detail: 'MP3, FLAC, WAV, AAC, OGG, M4A' },
  { label: 'Archives',     detail: 'ZIP, RAR, 7Z, TAR, GZ, BZ2' },
  { label: 'Programming',  detail: 'JS, TS, PY, Java, C++, Go, Rust, HTML, CSS' },
  { label: 'Executables',  detail: 'EXE, MSI, APK, DMG, DEB, RPM' },
  { label: 'Others',       detail: 'Everything else, grouped separately' },
]

export default function Home() {
  const { setCurrentPage, scanResults } = useAppStore()

  return (
    <div className="flex-1 overflow-auto bg-paper-50">

      {/* ── Hero ── */}
      <div className="border-b border-ink-200 px-10 py-10">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-3">
          Intelligent File Management
        </div>
        <h1 className="font-serif text-5xl font-medium text-ink-900 leading-[1.1] mb-4">
          A tidy desk<br/>starts here.
        </h1>
        <p className="font-sans text-[14px] text-ink-600 leading-relaxed max-w-lg">
          FileOrganizer scans your computer, categorises every file by type, date, or AI-predicted content,
          and proposes a clean folder structure — all before moving a single file.
          You stay in control from the first click to the last.
        </p>
        {scanResults.length > 0 && (
          <div className="mt-5 inline-flex items-center gap-3 bg-paper-100 border border-ink-200 px-4 py-2.5">
            <span className="font-sans text-[13px] text-ink-700">
              <span className="font-medium">{scanResults.length.toLocaleString()} files</span> indexed and ready to organize
            </span>
            <button
              onClick={() => setCurrentPage('preview')}
              className="flex items-center gap-1 font-sans text-[11px] uppercase tracking-wider text-ink-900 hover:text-ink-600 transition-colors"
            >
              Continue <ArrowRight size={10} />
            </button>
          </div>
        )}
      </div>

      {/* ── Quick start ── */}
      <div className="px-10 pt-8 pb-10 border-b border-ink-200">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-4">Quick start</div>
        <div className="grid grid-cols-3 gap-4">
          {ACTIONS.map(({ id, label, desc, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setCurrentPage(id)}
              className="text-left bg-paper-0 border border-ink-200 p-6 hover:border-ink-900 transition-colors duration-100 group"
            >
              <Icon size={16} strokeWidth={1.5} className="text-ink-600 mb-4" />
              <div className="font-sans text-[13px] font-medium text-ink-900 mb-1">{label}</div>
              <div className="font-sans text-[12px] text-ink-500 leading-relaxed">{desc}</div>
              <div className="mt-4 flex items-center gap-1 font-sans text-[11px] text-ink-900 opacity-0 group-hover:opacity-100 transition-opacity duration-100">
                Start <ArrowRight size={10} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ── How it works ── */}
      <div className="px-10 py-10 border-b border-ink-200">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-6">How it works</div>
        <div className="space-y-0">
          {HOW_IT_WORKS.map((item, i) => (
            <div
              key={item.step}
              className={`flex gap-8 py-6 ${i < HOW_IT_WORKS.length - 1 ? 'border-b border-ink-100' : ''}`}
            >
              <div className="flex-shrink-0 w-8">
                <div className="font-serif text-2xl font-medium text-ink-300">{item.step}</div>
              </div>
              <div>
                <div className="font-sans text-[13px] font-medium text-ink-900 mb-2 uppercase tracking-[0.05em]">
                  {item.label}
                </div>
                <p className="font-sans text-[13px] text-ink-600 leading-relaxed max-w-xl">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Trust pillars ── */}
      <div className="px-10 py-10 border-b border-ink-200">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-2">Why trust it</div>
        <h2 className="font-serif text-2xl font-medium text-ink-900 mb-6">
          Built around one rule:<br/>your files, your decisions.
        </h2>
        <div className="grid grid-cols-2 gap-4">
          {TRUST_PILLARS.map(({ icon: Icon, label, desc }) => (
            <div key={label} className="bg-paper-0 border border-ink-200 px-5 py-5 hover:border-ink-900 transition-colors duration-100">
              <Icon size={15} strokeWidth={1.5} className="text-ink-600 mb-3" />
              <div className="font-sans text-[13px] font-medium text-ink-900 mb-1.5">{label}</div>
              <p className="font-sans text-[12px] text-ink-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── What it organises ── */}
      <div className="px-10 py-10 border-b border-ink-200">
        <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-6">File categories</div>
        <div className="grid grid-cols-2 gap-0 border border-ink-200">
          {WHAT_IT_ORGANISES.map(({ label, detail }, i) => (
            <div
              key={label}
              className={[
                'px-5 py-4',
                i % 2 === 0 ? 'border-r border-ink-200' : '',
                i < WHAT_IT_ORGANISES.length - 2 ? 'border-b border-ink-200' : '',
              ].join(' ')}
            >
              <div className="font-sans text-[12px] font-medium text-ink-900 mb-0.5">{label}</div>
              <div className="font-sans text-[11px] text-ink-400">{detail}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Philosophy footer ── */}
      <div className="px-10 py-10">
        <div className="border border-dashed border-ink-300 px-8 py-7 max-w-xl">
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-3">Our philosophy</div>
          <p className="font-serif text-xl font-medium text-ink-900 leading-snug mb-4">
            "A file manager should feel like a trusted colleague, not a black box."
          </p>
          <p className="font-sans text-[12px] text-ink-500 leading-relaxed">
            Every action in FileOrganizer is transparent, logged, and reversible.
            We show you exactly what will happen before it happens —
            because the right tool respects that these are your files.
          </p>
        </div>
        <div className="mt-6 font-sans text-[11px] text-ink-400">
          All processing is local · No telemetry · No internet required · v1.0.0
        </div>
      </div>

    </div>
  )
}
