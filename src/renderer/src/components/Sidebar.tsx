import {
  Home, Search, Eye, FolderOpen, Copy, BookOpen, Radio, Wand2, Wrench,
  BarChart2, Settings, RotateCcw, type LucideIcon
} from 'lucide-react'
import { useAppStore, type Page } from '../store/appStore'
import logo from '../assets/logo.png'

interface NavItem { id: Page; label: string; icon: LucideIcon }
interface Section { label?: string; items: NavItem[] }

const SECTIONS: Section[] = [
  {
    items: [
      { id: 'home',    label: 'Overview', icon: Home },
      { id: 'scan',    label: 'Scan',     icon: Search },
      { id: 'preview', label: 'Preview',  icon: Eye },
      { id: 'organize',label: 'Organize', icon: FolderOpen },
    ]
  },
  {
    label: 'Tools',
    items: [
      { id: 'duplicates', label: 'Duplicates',   icon: Copy },
      { id: 'rules',      label: 'Rules',         icon: BookOpen },
      { id: 'watcher',    label: 'Watch Folder',  icon: Radio },
      { id: 'rename',     label: 'Smart Rename',  icon: Wand2 },
      { id: 'tools',      label: 'Tools',         icon: Wrench },
    ]
  },
  {
    label: 'Reports',
    items: [
      { id: 'analytics', label: 'Analytics', icon: BarChart2 },
      { id: 'recovery', label: 'Recovery',   icon: RotateCcw },
    ]
  }
]

export default function Sidebar() {
  const { currentPage, setCurrentPage, scanResults } = useAppStore()

  return (
    <aside className="w-52 flex-shrink-0 bg-paper-0 border-r border-ink-200 flex flex-col">
      {/* Brand */}
      <div className="px-4 pt-5 pb-5 border-b border-ink-200 flex items-center gap-3">
        <img src={logo} alt="FileOrganizer" className="w-8 h-8 object-contain flex-shrink-0" />
        <div>
          <div className="font-sans text-[10px] tracking-[0.14em] uppercase text-ink-500 mb-0.5">Desktop</div>
          <div className="font-serif text-[17px] font-medium leading-tight text-ink-900">
            File Organizer
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-2 overflow-y-auto">
        {SECTIONS.map((section, si) => (
          <div key={si}>
            {section.label && (
              <div className="font-sans text-[9px] tracking-[0.16em] uppercase text-ink-400 px-6 pt-4 pb-1 select-none">
                {section.label}
              </div>
            )}
            {section.items.map(({ id, label, icon: Icon }) => {
              const active = currentPage === id
              return (
                <button
                  key={id}
                  onClick={() => setCurrentPage(id)}
                  className={[
                    'w-full flex items-center gap-3 py-2.5 pr-4 text-left font-sans text-[13px] transition-colors duration-100',
                    active
                      ? 'bg-paper-100 text-ink-900 border-l-[3px] border-ink-900 pl-[21px]'
                      : 'text-ink-600 hover:bg-paper-100 hover:text-ink-900 border-l-[3px] border-transparent pl-[21px]',
                  ].join(' ')}
                >
                  <Icon size={14} strokeWidth={1.5} />
                  {label}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Settings */}
      <div className="border-t border-ink-100">
        <button
          onClick={() => setCurrentPage('settings')}
          className={[
            'w-full flex items-center gap-3 py-2.5 pr-4 text-left font-sans text-[13px] transition-colors duration-100',
            currentPage === 'settings'
              ? 'bg-paper-100 text-ink-900 border-l-[3px] border-ink-900 pl-[21px]'
              : 'text-ink-600 hover:bg-paper-100 hover:text-ink-900 border-l-[3px] border-transparent pl-[21px]',
          ].join(' ')}
        >
          <Settings size={14} strokeWidth={1.5} />
          Settings
        </button>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-ink-100">
        {scanResults.length > 0 && (
          <div className="font-sans text-[11px] text-ink-500 mb-1">
            {scanResults.length.toLocaleString()} files indexed
          </div>
        )}
        <div className="font-sans text-[10px] text-ink-400 tracking-wide">v1.0.0</div>
      </div>
    </aside>
  )
}
