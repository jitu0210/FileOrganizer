import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

const api = {
  scan: {
    start: (folders: string[], options: object) => ipcRenderer.invoke('scan:start', folders, options),
    onProgress: (cb: (data: { scanned: number; current: string }) => void) => {
      ipcRenderer.on('scan:progress', (_e, data) => cb(data))
      return () => ipcRenderer.removeAllListeners('scan:progress')
    }
  },
  organize: {
    plan: (entries: unknown[], mode: string, targetRoot: string) =>
      ipcRenderer.invoke('organize:plan', entries, mode, targetRoot),
    execute: (plans: unknown[], sessionId?: string) =>
      ipcRenderer.invoke('organize:execute', plans, sessionId),
    undo: (sessionId: string) => ipcRenderer.invoke('organize:undo', sessionId),
    onProgress: (cb: (data: { done: number; total: number }) => void) => {
      ipcRenderer.on('organize:progress', (_e, data) => cb(data))
      return () => ipcRenderer.removeAllListeners('organize:progress')
    }
  },
  duplicates: {
    find: (entries: unknown[]) => ipcRenderer.invoke('duplicates:find', entries),
    delete: (filePath: string) => ipcRenderer.invoke('duplicates:delete', filePath),
    onProgress: (cb: (data: { done: number; total: number }) => void) => {
      ipcRenderer.on('duplicates:progress', (_e, data) => cb(data))
      return () => ipcRenderer.removeAllListeners('duplicates:progress')
    }
  },
  rules: {
    getAll: () => ipcRenderer.invoke('rules:getAll'),
    create: (rule: object) => ipcRenderer.invoke('rules:create', rule),
    update: (id: number, fields: object) => ipcRenderer.invoke('rules:update', id, fields),
    delete: (id: number) => ipcRenderer.invoke('rules:delete', id),
  },
  watcher: {
    start: (folders: string[], targetRoot: string, mode: string) =>
      ipcRenderer.invoke('watcher:start', folders, targetRoot, mode),
    stop: () => ipcRenderer.invoke('watcher:stop'),
    status: () => ipcRenderer.invoke('watcher:status'),
    onEvent: (cb: (e: { time: string; file: string; category: string; action: string }) => void) => {
      ipcRenderer.on('watcher:event', (_e, data) => cb(data))
      return () => ipcRenderer.removeAllListeners('watcher:event')
    },
  },
  rename: {
    propose: (entries: unknown[]) => ipcRenderer.invoke('rename:propose', entries),
    apply: (proposals: unknown[]) => ipcRenderer.invoke('rename:apply', proposals),
  },
  tools: {
    findEmptyFolders: (folders: string[]) => ipcRenderer.invoke('tools:findEmptyFolders', folders),
    deleteFolder: (folderPath: string) => ipcRenderer.invoke('tools:deleteFolder', folderPath),
  },
  settings: {
    get: (key: string) => ipcRenderer.invoke('settings:get', key),
    set: (key: string, value: string) => ipcRenderer.invoke('settings:set', key, value),
    getAll: () => ipcRenderer.invoke('settings:getAll')
  },
  dialog: {
    selectFolder: () => ipcRenderer.invoke('dialog:selectFolder'),
    selectFile: () => ipcRenderer.invoke('dialog:selectFile')
  },
  recovery: {
    sessions: () => ipcRenderer.invoke('recovery:sessions'),
    preview: (sessionId: string) => ipcRenderer.invoke('recovery:preview', sessionId),
    execute: (sessionId: string) => ipcRenderer.invoke('recovery:execute', sessionId),
    onProgress: (cb: (data: { done: number; total: number }) => void) => {
      ipcRenderer.on('recovery:progress', (_e, data) => cb(data))
      return () => ipcRenderer.removeAllListeners('recovery:progress')
    }
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore
  window.electron = electronAPI
  // @ts-ignore
  window.api = api
}

export type API = typeof api
