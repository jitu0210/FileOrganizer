/// <reference types="vite/client" />

interface Window {
  api: {
    scan: {
      start: (folders: string[], options: object) => Promise<{ ok: boolean; data: import('./store/appStore').FileEntry[]; error?: string }>
      onProgress: (cb: (data: { scanned: number; current: string }) => void) => () => void
    }
    organize: {
      plan: (entries: unknown[], mode: string, targetRoot: string) => Promise<{ ok: boolean; data: import('./store/appStore').MovePlan[]; error?: string }>
      execute: (plans: unknown[], sessionId?: string) => Promise<{ ok: boolean; sessionId: string; results: { src: string; dst: string; status: 'ok' | 'error'; error?: string }[] }>
      undo: (sessionId: string) => Promise<{ ok: boolean; results: unknown[] }>
      onProgress: (cb: (data: { done: number; total: number }) => void) => () => void
    }
    duplicates: {
      find: (entries: unknown[]) => Promise<{ ok: boolean; data: import('./store/appStore').DuplicateGroup[]; error?: string }>
      delete: (filePath: string) => Promise<{ ok: boolean; error?: string }>
      onProgress: (cb: (data: { done: number; total: number }) => void) => () => void
    }
    rules: {
      getAll: () => Promise<any[]>
      create: (rule: object) => Promise<number>
      update: (id: number, fields: object) => Promise<boolean>
      delete: (id: number) => Promise<boolean>
    }
    watcher: {
      start: (folders: string[], targetRoot: string, mode: string) => Promise<boolean>
      stop: () => Promise<boolean>
      status: () => Promise<{ active: boolean; log: { time: string; file: string; category: string; action: string }[] }>
      onEvent: (cb: (e: { time: string; file: string; category: string; action: string }) => void) => () => void
    }
    rename: {
      propose: (entries: unknown[]) => Promise<{ original: import('./store/appStore').FileEntry; suggested: string; reason: string }[]>
      apply: (proposals: unknown[]) => Promise<{ originalPath: string; newPath: string; status: string; error?: string }[]>
    }
    tools: {
      findEmptyFolders: (folders: string[]) => Promise<string[]>
      deleteFolder: (folderPath: string) => Promise<{ ok: boolean; error?: string }>
    }
    settings: {
      get: (key: string) => Promise<string | null>
      set: (key: string, value: string) => Promise<boolean>
      getAll: () => Promise<Record<string, string>>
    }
    recovery: {
      sessions: () => Promise<{ session_id: string; started_at: string; total: number; done_count: number; undone_count: number; operations: string }[]>
      preview: (sessionId: string) => Promise<{ src: string; dst: string; operation: string }[]>
      execute: (sessionId: string) => Promise<{ ok: boolean; restored: number; skipped: number; errors: { src: string; dst: string; error: string }[] }>
      onProgress: (cb: (data: { done: number; total: number }) => void) => () => void
    }
    dialog: {
      selectFolder: () => Promise<string[]>
      selectFile: () => Promise<string | null>
    }
  }
}
