import fs from 'fs'
import path from 'path'
import { classify } from './classifier'

export interface FileEntry {
  path: string
  name: string
  ext: string
  size: number
  modified: Date
  category: string
}

export interface ScanOptions {
  ignorePaths?: string[]
  includeHidden?: boolean
  onProgress?: (scanned: number, current: string) => void
}

const DEFAULT_IGNORE = [
  'Windows', 'Program Files', 'Program Files (x86)', '$Recycle.Bin',
  'System Volume Information', 'node_modules', '.git', 'AppData',
  '_FileOrganizer_Backup'  // never re-scan our own backup folder
]

export async function scanFolders(folders: string[], options: ScanOptions = {}): Promise<FileEntry[]> {
  const {
    ignorePaths = DEFAULT_IGNORE,
    includeHidden = false,
    onProgress
  } = options

  const results: FileEntry[] = []
  let scanned = 0

  async function walk(dir: string): Promise<void> {
    let entries: fs.Dirent[]
    try {
      entries = await fs.promises.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }

    for (const entry of entries) {
      if (!includeHidden && entry.name.startsWith('.')) continue

      const fullPath = path.join(dir, entry.name)

      if (entry.isDirectory()) {
        const shouldIgnore = ignorePaths.some(
          (ig) => entry.name.toLowerCase() === ig.toLowerCase() || fullPath.toLowerCase().includes(ig.toLowerCase())
        )
        if (!shouldIgnore) {
          await walk(fullPath)
        }
        continue
      }

      if (!entry.isFile()) continue

      let stat: fs.Stats
      try {
        stat = await fs.promises.stat(fullPath)
      } catch {
        continue
      }

      const ext = path.extname(entry.name)
      const { category } = classify(entry.name, ext)

      results.push({
        path: fullPath,
        name: entry.name,
        ext,
        size: stat.size,
        modified: stat.mtime,
        category
      })

      scanned++
      if (onProgress && scanned % 100 === 0) {
        onProgress(scanned, fullPath)
      }
    }
  }

  for (const folder of folders) {
    await walk(folder)
  }

  if (onProgress) onProgress(scanned, 'done')
  return results
}
