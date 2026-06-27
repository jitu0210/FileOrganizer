import { ipcMain, dialog, BrowserWindow, shell, app } from 'electron'
import { randomUUID } from 'crypto'
import fs from 'fs'
import path from 'path'
import { scanFolders } from '../engines/scan'
import { buildMovePlan } from '../engines/organize'
import { findDuplicates } from '../engines/duplicates'
import { generateRenameProposals } from '../engines/rename'
import { findEmptyFolders, isEffectivelyEmpty } from '../engines/emptyFolders'
import { startWatcher, stopWatcher, isWatching, getEventLog } from '../engines/watcher'
import { getDb, getSetting, setSetting, logMove, getMoveLogForSession, getAllSessions } from '../db'
import logger from '../logger'
import type { FileEntry } from '../engines/scan'
import type { OrgMode, MovePlan } from '../engines/organize'

const RULES_ALLOWED_FIELDS = new Set(['name', 'priority', 'conditions_json', 'action_json', 'enabled'])

// Returns a safe destination path that does not already exist on disk, appending _(n) as needed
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

// Moves src to dst, falling back to copy+delete on cross-device errors
async function moveFile(src: string, dst: string): Promise<void> {
  try {
    await fs.promises.rename(src, dst)
  } catch (err: any) {
    if (err.code === 'EXDEV') {
      await fs.promises.copyFile(src, dst)
      await fs.promises.unlink(src)
    } else {
      throw err
    }
  }
}

let watcherSessionId: string | null = null

export function registerIpcHandlers(win: BrowserWindow): void {
  ipcMain.handle('scan:start', async (_event, folders: string[], options: { includeHidden?: boolean; ignorePaths?: string[] }) => {
    logger.info('Scan started', { folders })
    try {
      const results = await scanFolders(folders, {
        ...options,
        onProgress: (scanned, current) => {
          win.webContents.send('scan:progress', { scanned, current })
        }
      })
      return { ok: true, data: results }
    } catch (err) {
      logger.error('Scan failed', { err })
      return { ok: false, error: String(err) }
    }
  })

  ipcMain.handle('organize:plan', async (_event, entries: FileEntry[], mode: OrgMode, targetRoot: string) => {
    try {
      const plans = buildMovePlan(entries, mode, targetRoot)
      return { ok: true, data: plans }
    } catch (err) {
      return { ok: false, error: String(err) }
    }
  })

  ipcMain.handle('organize:execute', async (_event, plans: MovePlan[], sessionId?: string) => {
    const sid = sessionId || randomUUID()
    const backupEnabled = getSetting('backupBeforeMove') === 'true'
    const results: { src: string; dst: string; status: 'ok' | 'error'; error?: string }[] = []

    // Backups go to app userData — never inside the folder being organized
    let sessionBackupDir: string | null = null
    if (backupEnabled) {
      sessionBackupDir = path.join(app.getPath('userData'), 'backups', sid)
      await fs.promises.mkdir(sessionBackupDir, { recursive: true })
    }

    for (const plan of plans) {
      try {
        // Resolve on-disk collision at destination before touching anything
        const finalDst = await safeDestination(plan.dst)

        // Backup BEFORE creating any folders or moving — if backup fails, nothing is disturbed
        if (backupEnabled && sessionBackupDir) {
          const backupDst = await safeDestination(path.join(sessionBackupDir, path.basename(plan.src)))
          await fs.promises.copyFile(plan.src, backupDst)
        }

        await fs.promises.mkdir(path.dirname(finalDst), { recursive: true })
        await moveFile(plan.src, finalDst)

        // Log AFTER a successful move so a failed DB write never leaves empty folders
        logMove(sid, plan.src, finalDst)
        results.push({ src: plan.src, dst: finalDst, status: 'ok' })
      } catch (err) {
        results.push({ src: plan.src, dst: plan.dst, status: 'error', error: String(err) })
      }
      win.webContents.send('organize:progress', { done: results.length, total: plans.length })
    }

    return { ok: true, sessionId: sid, results }
  })

  ipcMain.handle('organize:undo', async (_event, sessionId: string) => {
    const moves = getMoveLogForSession(sessionId)
    const results: { src: string; dst: string; status: 'ok' | 'error'; error?: string }[] = []

    for (const move of [...moves].reverse()) {
      try {
        // Verify the moved file still exists at dst before trying to move it back
        await fs.promises.access(move.dst)

        // Avoid overwriting a file that was placed at the original path after the move
        let restorePath = move.src
        try {
          await fs.promises.access(move.src)
          // Something already at the original path — restore with a safe suffix
          const ext = path.extname(move.src)
          const base = path.join(path.dirname(move.src), path.basename(move.src, ext))
          let counter = 1
          while (true) {
            restorePath = `${base}_(restored_${counter})${ext}`
            try { await fs.promises.access(restorePath); counter++ } catch { break }
          }
        } catch {
          // Nothing at original path — safe to restore directly
        }

        await fs.promises.mkdir(path.dirname(restorePath), { recursive: true })
        await moveFile(move.dst, restorePath)
        results.push({ src: move.dst, dst: restorePath, status: 'ok' })
      } catch (err) {
        results.push({ src: move.dst, dst: move.src, status: 'error', error: String(err) })
      }
    }

    getDb().prepare("UPDATE move_log SET status = 'undone' WHERE session_id = ?").run(sessionId)
    return { ok: true, results }
  })

  ipcMain.handle('duplicates:find', async (_event, entries: FileEntry[]) => {
    try {
      const groups = await findDuplicates(entries, (done, total) => {
        win.webContents.send('duplicates:progress', { done, total })
      })
      return { ok: true, data: groups }
    } catch (err) {
      return { ok: false, error: String(err) }
    }
  })

  ipcMain.handle('duplicates:delete', async (_event, filePath: string) => {
    try {
      // Move to system trash so the file is recoverable, not permanently deleted
      await shell.trashItem(filePath)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: String(err) }
    }
  })

  // ── Rules ──────────────────────────────────────────────────────────────────
  ipcMain.handle('rules:getAll', () => {
    return getDb().prepare('SELECT * FROM rules ORDER BY priority ASC').all()
  })

  ipcMain.handle('rules:create', (_e, rule: { name: string; priority: number; conditions_json: string; action_json: string }) => {
    const info = getDb()
      .prepare('INSERT INTO rules (name, priority, conditions_json, action_json, enabled) VALUES (?, ?, ?, ?, 1)')
      .run(rule.name, rule.priority, rule.conditions_json, rule.action_json)
    return info.lastInsertRowid
  })

  ipcMain.handle('rules:update', (_e, id: number, fields: Record<string, unknown>) => {
    // Whitelist column names to prevent SQL injection from renderer-supplied keys
    const safeKeys = Object.keys(fields).filter(k => RULES_ALLOWED_FIELDS.has(k))
    if (safeKeys.length === 0) return false
    const sets = safeKeys.map(k => `${k} = ?`).join(', ')
    getDb().prepare(`UPDATE rules SET ${sets} WHERE id = ?`).run(...safeKeys.map(k => fields[k]), id)
    return true
  })

  ipcMain.handle('rules:delete', (_e, id: number) => {
    getDb().prepare('DELETE FROM rules WHERE id = ?').run(id)
    return true
  })

  // ── Watcher ────────────────────────────────────────────────────────────────
  ipcMain.handle('watcher:start', (_e, folders: string[], targetRoot: string, mode: string) => {
    watcherSessionId = randomUUID()
    const sid = watcherSessionId
    startWatcher(folders, targetRoot, mode, (event) => {
      win.webContents.send('watcher:event', event)
    }, (src, dst) => {
      // Log watcher moves so they appear in undo history
      logMove(sid, src, dst)
    })
    return true
  })

  ipcMain.handle('watcher:stop', () => { stopWatcher(); return true })

  ipcMain.handle('watcher:status', () => ({ active: isWatching(), log: getEventLog() }))

  // ── Rename ─────────────────────────────────────────────────────────────────
  ipcMain.handle('rename:propose', (_e, entries: FileEntry[]) => {
    return generateRenameProposals(entries)
  })

  ipcMain.handle('rename:apply', async (_e, proposals: Array<{ originalPath: string; suggested: string }>) => {
    const sid = randomUUID()
    const results: { originalPath: string; newPath: string; status: string; error?: string }[] = []
    for (const p of proposals) {
      const dir = path.dirname(p.originalPath)
      let newPath = path.join(dir, p.suggested)
      try {
        newPath = await safeDestination(newPath)
        await fs.promises.rename(p.originalPath, newPath)
        logMove(sid, p.originalPath, newPath, 'rename')
        results.push({ originalPath: p.originalPath, newPath, status: 'ok' })
      } catch (err) {
        results.push({ originalPath: p.originalPath, newPath, status: 'error', error: String(err) })
      }
    }
    return results
  })

  // ── Tools ──────────────────────────────────────────────────────────────────
  ipcMain.handle('tools:findEmptyFolders', async (_e, folders: string[]) => {
    return findEmptyFolders(folders)
  })

  ipcMain.handle('tools:deleteFolder', async (_e, folderPath: string) => {
    try {
      const stillEmpty = await isEffectivelyEmpty(folderPath)
      if (!stillEmpty) {
        return { ok: false, error: 'Folder is no longer empty — skipped to prevent data loss' }
      }
      await fs.promises.rm(folderPath, { recursive: true })
      return { ok: true }
    } catch (err) {
      return { ok: false, error: String(err) }
    }
  })

  ipcMain.handle('tools:organizeEmptyFolders', async (_e, folderPaths: string[], destRoot: string) => {
    const sid = randomUUID()
    const collectorDir = path.join(destRoot, '_Empty Folders')
    const results: { src: string; dst: string; status: 'ok' | 'error'; error?: string }[] = []

    try {
      await fs.promises.mkdir(collectorDir, { recursive: true })
    } catch (err) {
      return { ok: false, error: `Could not create collector folder: ${err}`, results: [] }
    }

    for (const folderPath of folderPaths) {
      // Re-verify still empty before touching anything
      const stillEmpty = await isEffectivelyEmpty(folderPath)
      if (!stillEmpty) {
        results.push({ src: folderPath, dst: '', status: 'error', error: 'No longer empty — skipped' })
        win.webContents.send('tools:organizeProgress', { done: results.length, total: folderPaths.length })
        continue
      }

      // Compute destination, avoiding name collisions inside the collector
      const folderName = path.basename(folderPath)
      let dst = path.join(collectorDir, folderName)
      let counter = 1
      while (true) {
        try { await fs.promises.access(dst); dst = path.join(collectorDir, `${folderName}_(${counter})`); counter++ }
        catch { break }
      }

      try {
        // Try atomic rename first; fall back to mkdir+rmdir for cross-device moves
        try {
          await fs.promises.rename(folderPath, dst)
        } catch (err: any) {
          if (err.code === 'EXDEV') {
            await fs.promises.mkdir(dst, { recursive: true })
            await fs.promises.rmdir(folderPath) // non-recursive — safe only because folder is empty
          } else {
            throw err
          }
        }
        logMove(sid, folderPath, dst, 'move')
        results.push({ src: folderPath, dst, status: 'ok' })
      } catch (err) {
        results.push({ src: folderPath, dst, status: 'error', error: String(err) })
      }

      win.webContents.send('tools:organizeProgress', { done: results.length, total: folderPaths.length })
    }

    return { ok: true, sessionId: sid, collectorDir, results }
  })

  // ── Recovery ───────────────────────────────────────────────────────────────
  ipcMain.handle('recovery:sessions', () => getAllSessions())

  ipcMain.handle('recovery:preview', (_e, sessionId: string) => {
    return getDb()
      .prepare("SELECT src, dst, operation FROM move_log WHERE session_id = ? AND status = 'done' ORDER BY id DESC")
      .all(sessionId)
  })

  ipcMain.handle('recovery:execute', async (_e, sessionId: string) => {
    const moves = getMoveLogForSession(sessionId)
    const results: { src: string; dst: string; status: 'ok' | 'skipped' | 'error'; error?: string }[] = []

    for (const move of [...moves].reverse()) {
      // File must still exist at its current (moved) location
      try { await fs.promises.access(move.dst) } catch {
        results.push({ src: move.dst, dst: move.src, status: 'skipped' })
        win.webContents.send('recovery:progress', { done: results.length, total: moves.length })
        continue
      }

      let restorePath = move.src
      try {
        await fs.promises.access(move.src)
        // Original path occupied — append _(recovered_n)
        const ext = path.extname(move.src)
        const base = path.join(path.dirname(move.src), path.basename(move.src, ext))
        let n = 1
        while (true) {
          restorePath = `${base}_(recovered_${n})${ext}`
          try { await fs.promises.access(restorePath); n++ } catch { break }
        }
      } catch { /* original path is free */ }

      try {
        await fs.promises.mkdir(path.dirname(restorePath), { recursive: true })
        await moveFile(move.dst, restorePath)
        results.push({ src: move.dst, dst: restorePath, status: 'ok' })
      } catch (err) {
        results.push({ src: move.dst, dst: move.src, status: 'error', error: String(err) })
      }
      win.webContents.send('recovery:progress', { done: results.length, total: moves.length })
    }

    getDb().prepare("UPDATE move_log SET status = 'undone' WHERE session_id = ?").run(sessionId)
    return {
      ok: true,
      restored: results.filter(r => r.status === 'ok').length,
      skipped: results.filter(r => r.status === 'skipped').length,
      errors: results.filter(r => r.status === 'error')
    }
  })

  // ── Settings ───────────────────────────────────────────────────────────────
  ipcMain.handle('settings:get', (_event, key: string) => getSetting(key))

  ipcMain.handle('settings:set', (_event, key: string, value: string) => {
    setSetting(key, value)
    return true
  })

  ipcMain.handle('settings:getAll', () => {
    const rows = getDb().prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
    return Object.fromEntries(rows.map((r) => [r.key, r.value]))
  })

  ipcMain.handle('dialog:selectFolder', async () => {
    const result = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'multiSelections'] })
    return result.canceled ? [] : result.filePaths
  })

  ipcMain.handle('dialog:selectFile', async () => {
    const result = await dialog.showOpenDialog(win, { properties: ['openFile'] })
    return result.canceled ? null : result.filePaths[0]
  })
}
