import chokidar, { FSWatcher } from 'chokidar'
import path from 'path'
import fs from 'fs'
import { classify } from './classifier'
import { getDestinationPath } from './organize'
import type { OrgMode } from './organize'
import logger from '../logger'

export interface WatchEvent {
  time: string
  file: string
  category: string
  action: string
}

let watcher: FSWatcher | null = null
const eventLog: WatchEvent[] = []

async function safeDestination(dst: string): Promise<string> {
  const ext = path.extname(dst)
  const base = path.join(path.dirname(dst), path.basename(dst, ext))
  let candidate = dst
  let counter = 1
  while (true) {
    try {
      await fs.promises.access(candidate)
      candidate = `${base}_(${counter})${ext}`
      counter++
    } catch {
      return candidate
    }
  }
}

export function startWatcher(
  folders: string[],
  targetRoot: string,
  mode: string,
  onEvent: (e: WatchEvent) => void,
  onMove?: (src: string, dst: string) => void
): void {
  if (watcher) watcher.close()
  watcher = chokidar.watch(folders, {
    ignoreInitial: true,
    depth: 1,
    awaitWriteFinish: { stabilityThreshold: 1500, pollInterval: 200 }
  })
  watcher.on('add', async (filePath: string) => {
    try {
      const name = path.basename(filePath)
      const ext = path.extname(filePath)
      const { category } = classify(name, ext)
      const stat = await fs.promises.stat(filePath)
      const entry = { path: filePath, name, ext, size: stat.size, modified: stat.mtime.toISOString(), category }

      // Build destination directly — watcher intentionally moves files from watched folder TO targetRoot
      const rawDst = getDestinationPath(entry as any, mode as OrgMode, targetRoot)
      const finalDst = await safeDestination(rawDst)

      await fs.promises.mkdir(path.dirname(finalDst), { recursive: true })

      try {
        await fs.promises.rename(filePath, finalDst)
      } catch (err: any) {
        if (err.code === 'EXDEV') {
          await fs.promises.copyFile(filePath, finalDst)
          await fs.promises.unlink(filePath)
        } else {
          throw err
        }
      }

      // Log so the move can be undone
      onMove?.(filePath, finalDst)

      const event: WatchEvent = {
        time: new Date().toLocaleTimeString(),
        file: name,
        category,
        action: `→ ${finalDst}`
      }
      eventLog.unshift(event)
      if (eventLog.length > 100) eventLog.pop()
      onEvent(event)
      logger.info('Watcher moved file', { src: filePath, dst: finalDst })
    } catch (err) {
      logger.error('Watcher error', { err, filePath })
    }
  })
}

export function stopWatcher(): void {
  if (watcher) { watcher.close(); watcher = null }
}

export function isWatching(): boolean { return watcher !== null }
export function getEventLog(): WatchEvent[] { return [...eventLog] }
