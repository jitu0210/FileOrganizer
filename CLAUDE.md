# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

FileOrganizer is an intelligent desktop application that scans a user's computer, categorizes files, and organizes them into structured folders. Safety is the top priority: every operation must be previewed before execution and fully reversible via undo. The PRD is in `Product Requirements Document (PRD) FileOrganizer.pdf`.

## Technology Stack

Per the PRD (Section 12), the intended stack is:

| Layer | Technology |
|---|---|
| Desktop shell | Electron + React **or** Tauri + React |
| Backend/logic | Node.js (Electron) **or** Rust (Tauri) |
| File operations | `fs/promises` (Node) or `std::fs` (Rust) |
| Database | SQLite (via `better-sqlite3` or `rusqlite`) |
| AI classification | Local ONNX models or optional cloud APIs |
| Duplicate detection | SHA-256 hashing + perceptual hashing (images) |
| OCR | Tesseract OCR |
| Search | SQLite FTS5 |
| Scheduling | OS cron / node-cron |
| Logging | Winston (Node) or SQLite log table |

**Decision needed at project start**: Electron + Node.js (easier web-dev onboarding) vs. Tauri + Rust (lower memory, faster file I/O). This choice affects every layer.

## Core Architecture Concepts

### Engine Separation
The app is built around four independent engines wired together by the UI:

1. **Scan Engine** — recursively walks folders, respects ignore-lists (system folders, hidden files toggle), emits a file manifest. Must handle 100k+ files in under 5 minutes using worker threads / async I/O.

2. **Organization Engine** — applies the chosen mode (by type, extension, date, size, project, or AI) to the manifest to produce a **proposed move plan** — never executes moves directly. Supports move, copy, rename, merge, and archive operations.

3. **Rule Engine** — user-defined rules (extension, size, date, keywords, AI category, regex) that override or augment the Organization Engine's output. Rules are evaluated in order; first match wins unless configured otherwise.

4. **AI Engine** — classifies files by reading filename, metadata, and document title; optional OCR; returns a category + confidence score. Local ONNX model is the default; cloud APIs are opt-in.

### Preview → Confirm → Execute → Undo Loop
Every destructive action follows this flow:
```
Scan → Manifest → Plan (preview) → User Approval → Execute → Log to SQLite → Undo available
```
The SQLite transaction log must persist across restarts so undo works after relaunch.

### Duplicate Detection
Two-pass approach:
1. Group files by exact hash (SHA-256) to find exact duplicates.
2. Perceptual hashing (`phash`) for near-duplicate images/videos.

User is shown original vs. duplicate with size and location; action (delete / move / ignore) is per-file and requires confirmation.

### Watch Folder / Scheduling
Background file system watcher (chokidar in Node; `notify` crate in Rust) monitors designated folders and queues new files through the Organization Engine. Scheduler uses OS cron or `node-cron` for daily/weekly/monthly runs.

## Key Features (Priority Order from PRD)

1. PC Scan (Feature 1) — foundation for everything
2. Smart Categorization (Feature 2) — 8 file categories with extensions
3. Organization Modes (Feature 3) — 8 modes (type, extension, date, month, year, size, project, AI content)
4. Preview Before Organizing (Feature 10) — non-negotiable safety gate
5. Undo Everything (Feature 11) — transaction log, rollback after restart
6. Duplicate Detection (Feature 4)
7. Organization Rules (Feature 12) — user-defined rule engine
8. Watch Folder (Feature 13) + Scheduled Organization (Feature 14)
9. Storage Analytics Dashboard (Feature 19)
10. AI Folder Suggestions (Feature 9) + Smart Rename (Feature 17)
11. Cloud Folder Support (Feature 20) — OneDrive, Google Drive, Dropbox (synced files only)

## Non-Functional Requirements (from PRD §8)

- **Performance**: scan 100,000 files < 5 min; multi-threaded; low memory
- **Security**: local processing by default; no file upload without explicit user opt-in; encrypted logs
- **Reliability**: zero data loss; automatic backup before move; transaction log
- **Usability**: one-click organization; preview mode; dark mode; accessibility support

## Settings Surface (from PRD §9)

The settings module controls: ignore folders, ignore extensions, include hidden files, backup-before-move toggle, auto-organize, auto-delete duplicates, schedule scans, AI sensitivity level.

## Development Commands

```bash
# Install dependencies
npm install

# Start dev server (Electron + Vite HMR)
npm run dev

# TypeScript check (no emit)
npm run lint          # runs tsc --noEmit across both tsconfigs

# Build for production (outputs to out/)
npm run build

# Package into installer
npm run package
```

Build outputs go to `out/main/`, `out/preload/`, and `out/renderer/`.

## Project Structure (as built)

```
src/
  main/
    index.ts             # Electron main, window creation
    logger.ts            # Winston logger → userData/logs/
    db/index.ts          # SQLite init, settings, move_log helpers
    engines/
      classifier.ts      # Extension + keyword → category + confidence
      scan.ts            # Recursive async folder walker
      organize.ts        # Builds MovePlan[] (never moves files directly)
      rules.ts           # User rule evaluation (condition + action)
      duplicates.ts      # SHA-256 streaming hash, groups by hash
    ipc/handlers.ts      # All ipcMain.handle registrations
  preload/index.ts       # contextBridge → window.api
  renderer/src/
    App.tsx              # Page router (useState, no react-router)
    store/appStore.ts    # Zustand global state
    pages/               # Home, ScanPage, PreviewPage, OrganizePage,
                         # DuplicatesPage, AnalyticsPage, SettingsPage
    components/          # Sidebar, FileCard, ProgressBar
```

## IPC Contract

All renderer↔main communication goes through `window.api` (defined in `src/renderer/src/env.d.ts`). Push events use `win.webContents.send` + `ipcRenderer.on` (scan:progress, organize:progress, duplicates:progress). Request-response uses `ipcMain.handle` / `ipcRenderer.invoke`.
