import crypto from 'crypto'
import fs from 'fs'
import type { FileEntry } from './scan'

export interface DuplicateGroup {
  hash: string
  files: FileEntry[]
}

async function hashFile(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256')
    const stream = fs.createReadStream(filePath)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
    stream.on('error', reject)
  })
}

export async function findDuplicates(
  entries: FileEntry[],
  onProgress?: (done: number, total: number) => void
): Promise<DuplicateGroup[]> {
  const hashMap = new Map<string, FileEntry[]>()
  let done = 0
  const total = entries.length

  for (const entry of entries) {
    try {
      const hash = await hashFile(entry.path)
      if (!hashMap.has(hash)) hashMap.set(hash, [])
      hashMap.get(hash)!.push(entry)
    } catch {
      // skip unreadable files
    }
    done++
    if (onProgress && done % 50 === 0) onProgress(done, total)
  }

  if (onProgress) onProgress(done, total)

  return Array.from(hashMap.entries())
    .filter(([, files]) => files.length > 1)
    .map(([hash, files]) => ({ hash, files }))
}
