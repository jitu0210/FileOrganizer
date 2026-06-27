import path from 'path'
import type { FileEntry } from './scan'

export interface RenameProposal {
  original: FileEntry
  suggested: string
  reason: string
}

export function generateRenameProposals(entries: FileEntry[]): RenameProposal[] {
  const proposals: RenameProposal[] = []
  // Track proposed names per-directory to prevent collisions within the same folder
  const usedNames = new Map<string, Set<string>>()

  for (const entry of entries) {
    const ext = entry.ext.toLowerCase()
    const nameWithoutExt = path.basename(entry.name, entry.ext)
    const date = new Date(entry.modified)
    const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`

    let suggested = ''
    let reason = ''

    if (/^screenshot/i.test(nameWithoutExt) || /^screen.shot/i.test(nameWithoutExt)) {
      const hms = `${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}${String(date.getSeconds()).padStart(2, '0')}`
      suggested = `Screenshot_${ymd}_${hms}${ext}`
      reason = 'Screenshot with timestamp'
    } else if (/^(IMG|DSC|DCIM|image|photo)_?\d/i.test(nameWithoutExt) && entry.category === 'Images') {
      suggested = `Photo_${ymd}${ext}`
      reason = 'Camera image renamed by date'
    } else if (/invoice|receipt|bill/i.test(nameWithoutExt)) {
      const month = date.toLocaleString('default', { month: 'long' })
      suggested = `Invoice_${month}_${date.getFullYear()}${ext}`
      reason = 'Invoice renamed by month'
    } else if (/resume|cv|curriculum/i.test(nameWithoutExt)) {
      suggested = `Resume_${ymd}${ext}`
      reason = 'Resume renamed with date'
    } else {
      const cleaned = nameWithoutExt
        .replace(/[_\-]+/g, ' ')
        .replace(/\s+/g, '_')
        .replace(/[^a-zA-Z0-9_]/g, '')
        .slice(0, 50)
      if (cleaned && cleaned !== nameWithoutExt) {
        suggested = `${cleaned}${ext}`
        reason = 'Cleaned filename'
      }
    }

    if (!suggested || suggested === entry.name) continue

    // Resolve collisions within the same directory
    const dir = path.dirname(entry.path)
    if (!usedNames.has(dir)) usedNames.set(dir, new Set())
    const dirUsed = usedNames.get(dir)!

    const suggestedLower = suggested.toLowerCase()
    if (dirUsed.has(suggestedLower)) {
      const sugExt = path.extname(suggested)
      const sugBase = path.basename(suggested, sugExt)
      let counter = 2
      let deduped = suggested
      while (dirUsed.has(deduped.toLowerCase())) {
        deduped = `${sugBase}_(${counter})${sugExt}`
        counter++
      }
      suggested = deduped
    }
    dirUsed.add(suggested.toLowerCase())

    proposals.push({ original: entry, suggested, reason })
  }

  return proposals
}
