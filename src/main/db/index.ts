import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'
import fs from 'fs'

let db: Database.Database

export function getDb(): Database.Database {
  if (!db) {
    const dbDir = path.join(app.getPath('userData'), 'data')
    fs.mkdirSync(dbDir, { recursive: true })
    db = new Database(path.join(dbDir, 'fileorganizer.db'))
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    migrate(db)
  }
  return db
}

function migrate(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS scan_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL,
      name TEXT NOT NULL,
      ext TEXT NOT NULL,
      size INTEGER NOT NULL,
      modified TEXT NOT NULL,
      category TEXT NOT NULL,
      hash TEXT,
      scanned_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS move_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      src TEXT NOT NULL,
      dst TEXT NOT NULL,
      operation TEXT NOT NULL DEFAULT 'move',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_move_log_session ON move_log(session_id);

    CREATE TABLE IF NOT EXISTS rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      priority INTEGER NOT NULL DEFAULT 0,
      conditions_json TEXT NOT NULL,
      action_json TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `)

  const defaults: Record<string, string> = {
    ignoreFolders: JSON.stringify(['Windows', 'Program Files', 'Program Files (x86)', 'System32', 'node_modules', '.git']),
    ignoreExtensions: JSON.stringify([]),
    includeHidden: 'false',
    backupBeforeMove: 'true',
    autoOrganize: 'false',
    aiSensitivity: '0.7'
  }
  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)')
  for (const [k, v] of Object.entries(defaults)) insert.run(k, v)
}

export function getSetting(key: string): string | null {
  const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined
  return row ? row.value : null
}

export function setSetting(key: string, value: string): void {
  getDb().prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value)
}

export function logMove(sessionId: string, src: string, dst: string, operation = 'move'): void {
  getDb()
    .prepare('INSERT INTO move_log (session_id, src, dst, operation, status) VALUES (?, ?, ?, ?, ?)')
    .run(sessionId, src, dst, operation, 'done')
}

export function getMoveLogForSession(sessionId: string): { src: string; dst: string; operation: string }[] {
  return getDb()
    .prepare('SELECT src, dst, operation FROM move_log WHERE session_id = ? AND status = ?')
    .all(sessionId, 'done') as { src: string; dst: string; operation: string }[]
}

export interface SessionSummary {
  session_id: string
  started_at: string
  total: number
  done_count: number
  undone_count: number
  operations: string
}

export function getAllSessions(): SessionSummary[] {
  return getDb().prepare(`
    SELECT
      session_id,
      MIN(created_at) AS started_at,
      COUNT(*)        AS total,
      SUM(CASE WHEN status = 'done'   THEN 1 ELSE 0 END) AS done_count,
      SUM(CASE WHEN status = 'undone' THEN 1 ELSE 0 END) AS undone_count,
      GROUP_CONCAT(DISTINCT operation) AS operations
    FROM move_log
    GROUP BY session_id
    ORDER BY started_at DESC
  `).all() as SessionSummary[]
}
