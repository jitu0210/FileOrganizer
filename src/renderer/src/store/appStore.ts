import { create } from 'zustand'

export interface FileEntry {
  path: string
  name: string
  ext: string
  size: number
  modified: string
  category: string
}

export interface MovePlan {
  src: string
  dst: string
  category: string
}

export interface DuplicateGroup {
  hash: string
  files: FileEntry[]
}

export type Page =
  | 'home' | 'scan' | 'preview' | 'organize'
  | 'duplicates' | 'rules' | 'watcher' | 'rename' | 'tools'
  | 'analytics' | 'settings' | 'recovery'

interface AppState {
  currentPage: Page
  scanResults: FileEntry[]
  scanFolders: string[]
  movePlan: MovePlan[]
  sessionId: string | null
  isScanning: boolean
  isOrganizing: boolean
  duplicates: DuplicateGroup[]
  settings: Record<string, string>
  setCurrentPage: (page: Page) => void
  setScanResults: (results: FileEntry[], folders: string[]) => void
  setMovePlan: (plan: MovePlan[]) => void
  setSessionId: (id: string | null) => void
  setIsScanning: (v: boolean) => void
  setIsOrganizing: (v: boolean) => void
  setDuplicates: (groups: DuplicateGroup[]) => void
  setSettings: (s: Record<string, string>) => void
  updateSetting: (key: string, value: string) => void
}

export const useAppStore = create<AppState>((set) => ({
  currentPage: 'home',
  scanResults: [],
  scanFolders: [],
  movePlan: [],
  sessionId: null,
  isScanning: false,
  isOrganizing: false,
  duplicates: [],
  settings: {},
  setCurrentPage: (page) => set({ currentPage: page }),
  setScanResults: (results, folders) => set({ scanResults: results, scanFolders: folders }),
  setMovePlan: (plan) => set({ movePlan: plan }),
  setSessionId: (id) => set({ sessionId: id }),
  setIsScanning: (v) => set({ isScanning: v }),
  setIsOrganizing: (v) => set({ isOrganizing: v }),
  setDuplicates: (groups) => set({ duplicates: groups }),
  setSettings: (s) => set({ settings: s }),
  updateSetting: (key, value) => set((state) => ({ settings: { ...state.settings, [key]: value } }))
}))
