import path from 'path'
import type { FileEntry } from './scan'
import { classify } from './classifier'

export type OrgMode = 'type' | 'extension' | 'date' | 'month' | 'year' | 'size' | 'content'

export interface MovePlan {
  src: string
  dst: string
  category: string
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function getSubfolder(entry: FileEntry, mode: OrgMode): string {
  const date = new Date(entry.modified)
  const year = date.getFullYear().toString()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const monthName = MONTH_NAMES[date.getMonth()]

  switch (mode) {
    case 'type':
      return entry.category

    case 'extension': {
      const ext = entry.ext ? entry.ext.replace(/^\./, '').toUpperCase() : 'NOEXT'
      return ext
    }

    case 'date':
      return path.join(year, `${month}-${monthName}`)

    case 'month':
      return monthName

    case 'year':
      return year

    case 'size': {
      const mb = entry.size / (1024 * 1024)
      if (mb < 10) return 'Small (under 10 MB)'
      if (mb < 100) return 'Medium (10-100 MB)'
      if (mb < 1024) return 'Large (100 MB - 1 GB)'
      return 'Very Large (over 1 GB)'
    }

    case 'content': {
      const { category } = classify(entry.name, entry.ext)
      return category
    }

    default:
      return 'Others'
  }
}

// Exported so the watcher can build a destination path without the containment check
export function getDestinationPath(entry: FileEntry, mode: OrgMode, targetRoot: string): string {
  return path.join(targetRoot, getSubfolder(entry, mode), entry.name)
}

export function buildMovePlan(entries: FileEntry[], mode: OrgMode, targetRoot: string): MovePlan[] {
  const normalizedRoot = path.normalize(targetRoot)
  const rootPrefix = normalizedRoot.endsWith(path.sep) ? normalizedRoot : normalizedRoot + path.sep
  const plans: MovePlan[] = []
  // Track destinations already claimed in this plan to prevent in-plan collisions
  const seenDsts = new Set<string>()

  for (const entry of entries) {
    // Only organize files that already live inside targetRoot — never pull in files from other folders
    const normalizedSrc = path.normalize(entry.path)
    if (!normalizedSrc.toLowerCase().startsWith(rootPrefix.toLowerCase())) continue

    const subfolder = getSubfolder(entry, mode)
    const ext = path.extname(entry.name)
    const base = path.basename(entry.name, ext)
    let dst = path.join(targetRoot, subfolder, entry.name)

    // Resolve name collisions within this plan
    let counter = 1
    while (seenDsts.has(dst.toLowerCase())) {
      dst = path.join(targetRoot, subfolder, `${base}_(${counter})${ext}`)
      counter++
    }
    seenDsts.add(dst.toLowerCase())

    if (path.normalize(dst).toLowerCase() !== normalizedSrc.toLowerCase()) {
      plans.push({ src: entry.path, dst, category: entry.category })
    }
  }

  return plans
}
