import fs from 'fs'
import path from 'path'

export async function isEffectivelyEmpty(dir: string): Promise<boolean> {
  let entries: fs.Dirent[]
  try { entries = await fs.promises.readdir(dir, { withFileTypes: true }) } catch { return false }
  if (entries.length === 0) return true
  for (const entry of entries) {
    if (entry.isFile()) return false
    if (entry.isDirectory()) {
      const childEmpty = await isEffectivelyEmpty(path.join(dir, entry.name))
      if (!childEmpty) return false
    }
  }
  return true
}

async function walk(dir: string, empties: string[]): Promise<void> {
  let entries: fs.Dirent[]
  try { entries = await fs.promises.readdir(dir, { withFileTypes: true }) } catch { return }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const fullPath = path.join(dir, entry.name)
    const empty = await isEffectivelyEmpty(fullPath)
    if (empty) { empties.push(fullPath); continue }
    await walk(fullPath, empties)
  }
}

export async function findEmptyFolders(rootFolders: string[]): Promise<string[]> {
  const empties: string[] = []
  for (const root of rootFolders) await walk(root, empties)
  return empties
}
