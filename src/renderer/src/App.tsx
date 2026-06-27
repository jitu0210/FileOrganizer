import Sidebar from './components/Sidebar'
import Home from './pages/Home'
import ScanPage from './pages/ScanPage'
import PreviewPage from './pages/PreviewPage'
import OrganizePage from './pages/OrganizePage'
import DuplicatesPage from './pages/DuplicatesPage'
import RulesPage from './pages/RulesPage'
import WatcherPage from './pages/WatcherPage'
import RenamePage from './pages/RenamePage'
import ToolsPage from './pages/ToolsPage'
import AnalyticsPage from './pages/AnalyticsPage'
import SettingsPage from './pages/SettingsPage'
import RecoveryPage from './pages/RecoveryPage'
import { useAppStore } from './store/appStore'

const PAGE_MAP = {
  home: Home,
  scan: ScanPage,
  preview: PreviewPage,
  organize: OrganizePage,
  duplicates: DuplicatesPage,
  rules: RulesPage,
  watcher: WatcherPage,
  rename: RenamePage,
  tools: ToolsPage,
  analytics: AnalyticsPage,
  settings: SettingsPage,
  recovery: RecoveryPage
}

export default function App() {
  const { currentPage } = useAppStore()
  const PageComponent = PAGE_MAP[currentPage]

  return (
    <div className="flex h-screen bg-paper-50 text-ink-900 overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <PageComponent />
      </main>
    </div>
  )
}
