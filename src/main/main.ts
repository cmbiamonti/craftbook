import { app, BrowserWindow, ipcMain, dialog, shell, nativeTheme } from 'electron'
import * as path from 'path'
import * as fs   from 'fs'

// ─── Dev mode ────────────────────────────────────────────────────────────────
const IS_DEV = !app.isPackaged

console.log('[CraftBook] IS_DEV:', IS_DEV)
console.log('[CraftBook] __dirname:', __dirname)

// ─── better-sqlite3 ──────────────────────────────────────────────────────────
// eslint-disable-next-line @typescript-eslint/no-var-requires
const Database = require('better-sqlite3')

let db:  ReturnType<typeof Database> | null = null
let win: BrowserWindow | null = null

// ─── DB paths ────────────────────────────────────────────────────────────────
function getUserDataPath(): string {
  return app.getPath('userData')
}
function getDbPath(): string {
  return path.join(getUserDataPath(), 'craftbook.db')
}

// ─── initDB ──────────────────────────────────────────────────────────────────
function initDB(): void {
  const dbPath = getDbPath()
  console.log('[CraftBook] DB path:', dbPath)

  const dir = path.dirname(dbPath)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })

  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  createSchema()
  console.log('[CraftBook] Database initialized OK')
}

// ─── createSchema ────────────────────────────────────────────────────────────
function createSchema(): void {
  if (!db) return

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS works (
      id                    INTEGER PRIMARY KEY AUTOINCREMENT,
      title                 TEXT NOT NULL,
      sku                   TEXT UNIQUE,
      author                TEXT,
      creation_date         TEXT,
      production_place      TEXT,
      category              TEXT,
      object_type           TEXT,
      materials             TEXT,
      materials_provenance  TEXT,
      technique             TEXT,
      work_time_hours       REAL,
      production_process    TEXT,
      height_cm             REAL,
      width_cm              REAL,
      depth_cm              REAL,
      weight_kg             REAL,
      colors                TEXT,
      variants              TEXT,
      condition             TEXT DEFAULT 'Nuovo',
      photo_notes           TEXT,
      video_url             TEXT,
      drawings_notes        TEXT,
      narrative_description TEXT,
      inspiration           TEXT,
      craft_tradition       TEXT,
      cultural_meaning      TEXT,
      awards                TEXT,
      price                 REAL,
      currency              TEXT DEFAULT 'EUR',
      availability          TEXT DEFAULT 'Pezzo unico',
      quantity              INTEGER DEFAULT 1,
      sales_channels        TEXT,
      shipping_notes        TEXT,
      shipping_cost_pct     REAL,
      certificate           INTEGER DEFAULT 0,
      signature             TEXT,
      serial_number         TEXT,
      edition_limited       TEXT,
      documents_notes       TEXT,
      care_instructions     TEXT,
      material_sensitivity  TEXT,
      cleaning_method       TEXT,
      restoration_possible  INTEGER DEFAULT 0,
      style                 TEXT,
      geographic_area       TEXT,
      period_collection     TEXT,
      status                TEXT DEFAULT 'available',
      created_at            TEXT DEFAULT (datetime('now')),
      updated_at            TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS work_images (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      work_id     INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
      path        TEXT NOT NULL,
      is_primary  INTEGER DEFAULT 0,
      position    INTEGER DEFAULT 0,
      caption     TEXT,
      created_at  TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS work_tags (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      work_id INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
      tag     TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS provenance (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      work_id     INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
      owner_name  TEXT,
      event_type  TEXT,
      event_name  TEXT,
      location    TEXT,
      date_from   TEXT,
      date_to     TEXT,
      notes       TEXT
    );

    CREATE TABLE IF NOT EXISTS catalogs (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      title           TEXT NOT NULL,
      subtitle        TEXT,
      cover_color     TEXT DEFAULT '#C97D3A',
      layout          TEXT DEFAULT '1-per-page',
      include_prices  INTEGER DEFAULT 1,
      include_qr      INTEGER DEFAULT 1,
      include_index   INTEGER DEFAULT 0,
      created_at      TEXT DEFAULT (datetime('now')),
      updated_at      TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS catalog_works (
      catalog_id  INTEGER NOT NULL REFERENCES catalogs(id) ON DELETE CASCADE,
      work_id     INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
      position    INTEGER DEFAULT 0,
      PRIMARY KEY (catalog_id, work_id)
    );
  `)

  try {
    db.exec(`
      CREATE VIRTUAL TABLE IF NOT EXISTS works_fts USING fts5(
        title, materials, technique, description,
        content='works', content_rowid='id'
      );
    `)
  } catch {
    console.log('[CraftBook] FTS5 not available, using LIKE search')
  }
}

// ─── createWindow ────────────────────────────────────────────────────────────
function createWindow(): void {
  const preloadPath = path.join(__dirname, 'preload.js')
  console.log('[CraftBook] preload path:', preloadPath)
  console.log('[CraftBook] preload exists:', fs.existsSync(preloadPath))

  win = new BrowserWindow({
    width:     1400,
    height:    900,
    minWidth:  1024,
    minHeight: 700,
    backgroundColor: '#0c0a09',
    show: false,
    ...(process.platform === 'darwin' ? { titleBarStyle: 'hiddenInset' as const } : {}),
    webPreferences: {
      preload:          preloadPath,
      contextIsolation: true,
      nodeIntegration:  false,
      webSecurity:      false,
      sandbox:          false,
    },
  })

  win.once('ready-to-show', () => {
    win?.show()
    if (IS_DEV) {
      win?.webContents.openDevTools({ mode: 'detach' })
    }
  })

  if (IS_DEV) {
    const devUrl = 'http://127.0.0.1:5173'
    console.log('[CraftBook] Loading DEV URL:', devUrl)

    const tryLoad = (attempt = 1) => {
      win?.loadURL(devUrl).catch((err: Error) => {
        if (attempt <= 10) {
          console.log(`[CraftBook] Vite not ready (attempt ${attempt}), retrying in 1.5s...`)
          setTimeout(() => tryLoad(attempt + 1), 1500)
        } else {
          console.error('[CraftBook] Could not connect to Vite:', err.message)
        }
      })
    }
    tryLoad()

  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html')
    console.log('[CraftBook] Loading PROD file:', indexPath)
    win.loadFile(indexPath).catch((err: Error) => {
      console.error('[CraftBook] loadFile failed:', err.message)
    })
  }

  win.webContents.on('did-finish-load', () => {
    console.log('[CraftBook] Page loaded OK ✓')
  })

  win.webContents.on('did-fail-load', (_e, code, desc, url) => {
    console.error(`[CraftBook] did-fail-load: ${code} ${desc} ${url}`)
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      shell.openExternal(url).catch(console.error)
    }
    return { action: 'deny' }
  })

  win.on('closed', () => { win = null })
}

// ─── App lifecycle ────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  console.log('[CraftBook] App ready')
  try {
    initDB()
  } catch (err) {
    console.error('[CraftBook] DB init error:', err)
  }
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    try { db?.close() } catch {}
    app.quit()
  }
})

// ─── Safe DB wrapper ──────────────────────────────────────────────────────────
function safe<T>(fn: () => T): T {
  if (!db) throw new Error('Database not initialized')
  return fn()
}

// ═════════════════════════════════════════════════════════════════════════════
// IPC HANDLERS
// ═════════════════════════════════════════════════════════════════════════════

// ─── Works ───────────────────────────────────────────────────────────────────
ipcMain.handle('works:getAll', (_e, filters?: {
  category?: string
  status?:   string
  search?:   string
  tag?:      string
  sortBy?:   string
  sortDir?:  string
}) => safe(() => {
  let query = `
    SELECT w.*,
      GROUP_CONCAT(DISTINCT wt.tag) AS tags_concat,
      (SELECT path FROM work_images
       WHERE work_id = w.id AND is_primary = 1 LIMIT 1) AS primary_image
    FROM works w
    LEFT JOIN work_tags wt ON wt.work_id = w.id
  `
  const conditions: string[] = []
  const params: unknown[] = []

  if (filters?.category)       { conditions.push('w.category = ?');  params.push(filters.category) }
  if (filters?.status)         { conditions.push('w.status = ?');    params.push(filters.status)   }
  if (filters?.tag)            { conditions.push('wt.tag = ?');      params.push(filters.tag)      }
  if (filters?.search?.trim()) {
    conditions.push('(w.title LIKE ? OR w.materials LIKE ? OR w.technique LIKE ? OR w.narrative_description LIKE ? OR w.category LIKE ?)')
    const s = `%${filters.search.trim()}%`
    params.push(s, s, s, s, s)
  }

  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ')
  query += ' GROUP BY w.id'

  const sortMap: Record<string, string> = {
    title:    'w.title',
    date:     'w.creation_date',
    price:    'w.price',
    created:  'w.created_at',
    category: 'w.category',
  }
  const sortCol = sortMap[filters?.sortBy ?? ''] ?? 'w.created_at'
  const sortDir = filters?.sortDir === 'asc' ? 'ASC' : 'DESC'
  query += ` ORDER BY ${sortCol} ${sortDir}`

  type Row = Record<string, unknown> & { tags_concat: string | null }
  const rows = db.prepare(query).all(...params) as Row[]

  return rows.map(row => ({
    ...row,
    tags: row.tags_concat ? row.tags_concat.split(',').filter(Boolean) : [],
  }))
}))

ipcMain.handle('works:getById', (_e, id: number) => safe(() => {
  const work = db.prepare('SELECT * FROM works WHERE id = ?').get(id)
  if (!work) return null

  const images     = db.prepare('SELECT * FROM work_images WHERE work_id = ? ORDER BY position ASC').all(id)
  const tagRows    = db.prepare('SELECT tag FROM work_tags WHERE work_id = ?').all(id) as { tag: string }[]
  const provenance = db.prepare('SELECT * FROM provenance WHERE work_id = ? ORDER BY date_from DESC').all(id)

  return {
    ...work,
    images,
    tags: tagRows.map(t => t.tag),
    provenance,
  }
}))

ipcMain.handle('works:create', (_e, work: Record<string, unknown>, tags: string[]) => safe(() => {
  const SKIP = new Set(['id', 'images', 'tags', 'provenance', 'primary_image', 'tags_concat'])
  const cols  = Object.keys(work).filter(k => !SKIP.has(k) && work[k] !== undefined)
  const vals  = cols.map(c => work[c] ?? null)

  const result = db.prepare(
    `INSERT INTO works (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`
  ).run(...vals)

  const newId = result.lastInsertRowid as number

  if (tags?.length) {
    const stmt = db.prepare('INSERT INTO work_tags (work_id, tag) VALUES (?, ?)')
    db.transaction((ts: string[]) => {
      ts.forEach(t => stmt.run(newId, t.trim().toLowerCase()))
    })(tags)
  }
  return newId
}))

ipcMain.handle('works:update', (_e, id: number, work: Record<string, unknown>, tags?: string[]) => safe(() => {
  const SKIP = new Set(['id', 'images', 'tags', 'provenance', 'primary_image', 'tags_concat'])
  const cols  = Object.keys(work).filter(k => !SKIP.has(k))

  if (cols.length) {
    const vals = cols.map(c => work[c] ?? null)
    db.prepare(
      `UPDATE works SET ${cols.map(c => `${c} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`
    ).run(...vals, id)
  }

  if (tags !== undefined) {
    db.prepare('DELETE FROM work_tags WHERE work_id = ?').run(id)
    if (tags.length) {
      const stmt = db.prepare('INSERT INTO work_tags (work_id, tag) VALUES (?, ?)')
      db.transaction((ts: string[]) => {
        ts.forEach(t => stmt.run(id, t.trim().toLowerCase()))
      })(tags)
    }
  }
  return true
}))

ipcMain.handle('works:delete', (_e, id: number) => safe(() => {
  const images = db.prepare(
    'SELECT path FROM work_images WHERE work_id = ?'
  ).all(id) as { path: string }[]

  images.forEach(img => {
    try {
      if (img.path && fs.existsSync(img.path)) fs.unlinkSync(img.path)
    } catch {}
  })

  db.prepare('DELETE FROM works WHERE id = ?').run(id)
  return true
}))

ipcMain.handle('works:getStats', () => safe(() => ({
  total:      (db.prepare('SELECT COUNT(*) AS c FROM works').get() as { c: number }).c,
  available:  (db.prepare("SELECT COUNT(*) AS c FROM works WHERE status = 'available'").get() as { c: number }).c,
  sold:       (db.prepare("SELECT COUNT(*) AS c FROM works WHERE status = 'sold'").get() as { c: number }).c,
  catalogs:   (db.prepare('SELECT COUNT(*) AS c FROM catalogs').get() as { c: number }).c,
  categories: db.prepare(
    'SELECT category, COUNT(*) AS count FROM works WHERE category IS NOT NULL GROUP BY category ORDER BY count DESC'
  ).all() as { category: string; count: number }[],
})))

ipcMain.handle('works:generateSKU', (_e, category?: string) => safe(() => {
  const prefix = category ? category.substring(0, 2).toUpperCase() : 'CB'
  const year   = new Date().getFullYear()
  const last   = db.prepare(
    "SELECT sku FROM works WHERE sku LIKE ? ORDER BY id DESC LIMIT 1"
  ).get(`${prefix}-${year}-%`) as { sku: string } | undefined

  const num = last?.sku
    ? parseInt(last.sku.split('-').pop() ?? '0', 10) + 1
    : 1

  return `${prefix}-${year}-${String(num).padStart(4, '0')}`
}))

// ─── Images ───────────────────────────────────────────────────────────────────
ipcMain.handle('images:upload', async (_e, workId: number, filePaths: string[]) => {
  if (!db) throw new Error('DB not ready')

  const imgDir = path.join(getUserDataPath(), 'images', String(workId))
  if (!fs.existsSync(imgDir)) fs.mkdirSync(imgDir, { recursive: true })

  const { c: existingCount } = db.prepare(
    'SELECT COUNT(*) AS c FROM work_images WHERE work_id = ?'
  ).get(workId) as { c: number }

  const saved: unknown[] = []

  for (let i = 0; i < filePaths.length; i++) {
    const src = filePaths[i]
    if (!src || !fs.existsSync(src)) continue

    const ext  = path.extname(src) || '.jpg'
    const dest = path.join(imgDir, `${Date.now()}_${i}${ext}`)
    fs.copyFileSync(src, dest)

    const isPrimary = existingCount === 0 && i === 0 ? 1 : 0
    const position  = existingCount + i

    const r = db.prepare(
      'INSERT INTO work_images (work_id, path, is_primary, position, caption) VALUES (?, ?, ?, ?, ?)'
    ).run(workId, dest, isPrimary, position, '')

    saved.push({
      id:         r.lastInsertRowid,
      work_id:    workId,
      path:       dest,
      is_primary: isPrimary,
      position,
    })
  }
  return saved
})

ipcMain.handle('images:selectFiles', async () => {
  if (!win) return []
  const r = await dialog.showOpenDialog(win, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp'] }],
  })
  return r.filePaths
})

ipcMain.handle('images:updatePositions', (
  _e, images: { id: number; position: number }[]
) => safe(() => {
  const stmt = db.prepare('UPDATE work_images SET position = ? WHERE id = ?')
  db.transaction((imgs: { id: number; position: number }[]) => {
    imgs.forEach(i => stmt.run(i.position, i.id))
  })(images)
  return true
}))

ipcMain.handle('images:setPrimary', (_e, workId: number, imageId: number) => safe(() => {
  db.prepare('UPDATE work_images SET is_primary = 0 WHERE work_id = ?').run(workId)
  db.prepare('UPDATE work_images SET is_primary = 1 WHERE id = ?').run(imageId)
  return true
}))

ipcMain.handle('images:delete', (_e, id: number, filePath: string) => safe(() => {
  db.prepare('DELETE FROM work_images WHERE id = ?').run(id)
  if (filePath && fs.existsSync(filePath)) {
    try { fs.unlinkSync(filePath) } catch {}
  }
  return true
}))

/**
 * images:toBase64
 *
 * Legge il file dal disco e lo restituisce come stringa base64.
 * La correzione EXIF orientation avviene nel RENDERER (imageUtils.ts)
 * tramite Canvas API — non serve farla qui nel main process.
 *
 * Il renderer chiama:
 *   const raw   = await window.craftbook.images.toBase64(filePath)
 *   const fixed = await fixImageOrientation(raw)   // ← in imageUtils.ts
 *
 * oppure direttamente:
 *   const fixed = await loadAndFixImage(filePath)  // ← helper in imageUtils.ts
 */
ipcMain.handle('images:toBase64', (_e: any, filePath: string) => {
  if (!filePath) return null

  // Normalize path (Windows backslashes)
  const normalizedPath = filePath.replace(/\\/g, '/')
  const absolutePath   = filePath.startsWith('/')
    ? filePath
    : filePath

  if (!fs.existsSync(absolutePath)) {
    console.warn('[main] toBase64: file not found:', absolutePath)
    return null
  }

  try {
    const buffer  = fs.readFileSync(absolutePath)
    const rawExt  = path.extname(absolutePath).slice(1).toLowerCase()

    // Map extension to MIME type
    const mimeMap: Record<string, string> = {
      'jpg':  'jpeg',
      'jpeg': 'jpeg',
      'png':  'png',
      'webp': 'webp',
      'gif':  'gif',
      'bmp':  'bmp',
    }
    const mimeType = mimeMap[rawExt] ?? 'jpeg'

    return `data:image/${mimeType};base64,${buffer.toString('base64')}`
  } catch (err) {
    console.error('[main] toBase64 error:', err)
    return null
  }
})

// ─── Tags ────────────────────────────────────────────────────────────────────
ipcMain.handle('tags:getAll', () => safe(() =>
  db.prepare(
    'SELECT tag, COUNT(*) AS count FROM work_tags GROUP BY tag ORDER BY count DESC'
  ).all() as { tag: string; count: number }[]
))

// ─── Catalogs ────────────────────────────────────────────────────────────────
ipcMain.handle('catalogs:getAll', () => safe(() =>
  db.prepare('SELECT * FROM catalogs ORDER BY updated_at DESC').all()
))

ipcMain.handle('catalogs:getById', (_e, id: number) => safe(() => {
  const catalog = db.prepare('SELECT * FROM catalogs WHERE id = ?').get(id)
  if (!catalog) return null

  const works = db.prepare(`
    SELECT w.*, wi.path AS primary_image
    FROM works w
    JOIN catalog_works cw ON cw.work_id = w.id
    LEFT JOIN work_images wi ON wi.work_id = w.id AND wi.is_primary = 1
    WHERE cw.catalog_id = ?
    ORDER BY cw.position ASC
  `).all(id)

  return { ...catalog, works }
}))

ipcMain.handle('catalogs:create', (
  _e, catalog: Record<string, unknown>, workIds: number[]
) => safe(() => {
  const r = db.prepare(`
    INSERT INTO catalogs (title, subtitle, cover_color, layout, include_prices, include_qr, include_index)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    catalog.title,
    catalog.subtitle       ?? null,
    catalog.cover_color    ?? '#C97D3A',
    catalog.layout         ?? '1-per-page',
    catalog.include_prices ?? 1,
    catalog.include_qr     ?? 1,
    catalog.include_index  ?? 0,
  )
  const newId = r.lastInsertRowid as number

  if (workIds?.length) {
    const stmt = db.prepare(
      'INSERT INTO catalog_works (catalog_id, work_id, position) VALUES (?, ?, ?)'
    )
    db.transaction((ids: number[]) => {
      ids.forEach((wid, pos) => stmt.run(newId, wid, pos))
    })(workIds)
  }
  return newId
}))

ipcMain.handle('catalogs:update', (
  _e, id: number, catalog: Record<string, unknown>, workIds?: number[]
) => safe(() => {
  const SKIP = new Set(['id', 'works'])
  const cols  = Object.keys(catalog).filter(k => !SKIP.has(k))

  if (cols.length) {
    db.prepare(
      `UPDATE catalogs SET ${cols.map(c => `${c} = ?`).join(', ')}, updated_at = datetime('now') WHERE id = ?`
    ).run(...cols.map(c => catalog[c] ?? null), id)
  }

  if (workIds !== undefined) {
    db.prepare('DELETE FROM catalog_works WHERE catalog_id = ?').run(id)
    if (workIds.length) {
      const stmt = db.prepare(
        'INSERT INTO catalog_works (catalog_id, work_id, position) VALUES (?, ?, ?)'
      )
      db.transaction((ids: number[]) => {
        ids.forEach((wid, pos) => stmt.run(id, wid, pos))
      })(workIds)
    }
  }
  return true
}))

ipcMain.handle('catalogs:delete', (_e, id: number) => safe(() => {
  db.prepare('DELETE FROM catalogs WHERE id = ?').run(id)
  return true
}))

// ─── Settings ────────────────────────────────────────────────────────────────
ipcMain.handle('settings:get', (_e, key: string) => safe(() => {
  const row = db.prepare(
    'SELECT value FROM settings WHERE key = ?'
  ).get(key) as { value: string } | undefined
  return row ? JSON.parse(row.value) : null
}))

ipcMain.handle('settings:set', (_e, key: string, value: unknown) => safe(() => {
  db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, JSON.stringify(value))
  return true
}))

ipcMain.handle('settings:getAll', () => safe(() => {
  const rows = db.prepare(
    'SELECT key, value FROM settings'
  ).all() as { key: string; value: string }[]
  return Object.fromEntries(rows.map(r => [r.key, JSON.parse(r.value)]))
}))

ipcMain.handle('settings:uploadLogo', async () => {
  if (!win) return null
  const r = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'svg'] }],
  })
  if (!r.filePaths.length) return null
  const src  = r.filePaths[0]
  const dest = path.join(getUserDataPath(), `logo${path.extname(src)}`)
  fs.copyFileSync(src, dest)
  return dest
})

// ─── Provenance ───────────────────────────────────────────────────────────────
ipcMain.handle('provenance:getByWork', (_e, workId: number) => safe(() =>
  db.prepare(
    'SELECT * FROM provenance WHERE work_id = ? ORDER BY date_from DESC'
  ).all(workId)
))

ipcMain.handle('provenance:add', (_e, entry: {
  work_id:     number
  owner_name?: string
  event_type?: string
  event_name?: string
  location?:   string
  date_from?:  string
  date_to?:    string
  notes?:      string
}) => safe(() =>
  db.prepare(`
    INSERT INTO provenance
      (work_id, owner_name, event_type, event_name, location, date_from, date_to, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    entry.work_id,
    entry.owner_name ?? null,
    entry.event_type ?? null,
    entry.event_name ?? null,
    entry.location   ?? null,
    entry.date_from  ?? null,
    entry.date_to    ?? null,
    entry.notes      ?? null,
  ).lastInsertRowid
))

ipcMain.handle('provenance:delete', (_e, id: number) => safe(() => {
  db.prepare('DELETE FROM provenance WHERE id = ?').run(id)
  return true
}))

// ─── Backup ───────────────────────────────────────────────────────────────────
ipcMain.handle('backup:create', async () => {
  if (!win) return null
  const r = await dialog.showSaveDialog(win, {
    defaultPath: `craftbook-backup-${new Date().toISOString().slice(0, 10)}.db`,
    filters: [{ name: 'Database', extensions: ['db'] }],
  })
  if (r.filePath) {
    fs.copyFileSync(getDbPath(), r.filePath)
    return r.filePath
  }
  return null
})

ipcMain.handle('backup:restore', async () => {
  if (!win) return false
  const r = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'Database', extensions: ['db'] }],
  })
  if (r.filePaths.length > 0) {
    try { db?.close() } catch {}
    fs.copyFileSync(r.filePaths[0], getDbPath())
    initDB()
    return true
  }
  return false
})

// ─── Export ───────────────────────────────────────────────────────────────────
ipcMain.handle('export:showSaveDialog', async (
  _e, options: Electron.SaveDialogOptions
) => {
  if (!win) return undefined
  const r = await dialog.showSaveDialog(win, options)
  return r.filePath
})

ipcMain.handle('export:writeFile', (_e, filePath: string, data: unknown) => {
  try {
    if (data instanceof ArrayBuffer) {
      fs.writeFileSync(filePath, Buffer.from(data))
    } else if (ArrayBuffer.isView(data)) {
      fs.writeFileSync(filePath, Buffer.from(data.buffer as ArrayBuffer))
    } else if (typeof data === 'string') {
      fs.writeFileSync(filePath, data, 'utf8')
    } else {
      // Fallback — Uint8Array serializzato via IPC come plain object
      fs.writeFileSync(
        filePath,
        Buffer.from(Object.values(data as Record<string, number>))
      )
    }
    return true
  } catch (err) {
    console.error('[CraftBook] export:writeFile error:', err)
    return false
  }
})

ipcMain.handle('export:openFile', (_e, filePath: string) => {
  shell.openPath(filePath).catch(console.error)
})

ipcMain.handle('export:csv', async (_e, works: Record<string, unknown>[]) => {
  if (!win) return null
  const r = await dialog.showSaveDialog(win, {
    defaultPath: 'craftbook-export.csv',
    filters: [{ name: 'CSV', extensions: ['csv'] }],
  })
  if (!r.filePath) return null

  const headers = [
    'title', 'sku', 'category', 'technique', 'materials',
    'price', 'currency', 'availability', 'quantity',
    'height_cm', 'width_cm', 'depth_cm', 'weight_kg',
    'colors', 'condition', 'narrative_description', 'creation_date',
  ]

  const rows = works.map(w =>
    headers.map(h =>
      w[h] != null ? `"${String(w[h]).replace(/"/g, '""')}"` : ''
    ).join(',')
  )

  fs.writeFileSync(r.filePath, [headers.join(','), ...rows].join('\n'), 'utf8')
  return r.filePath
})

// ─── Import ───────────────────────────────────────────────────────────────────
ipcMain.handle('import:selectCSV', async () => {
  if (!win) return null
  const r = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'CSV', extensions: ['csv'] }],
  })
  return r.filePaths.length ? fs.readFileSync(r.filePaths[0], 'utf8') : null
})

// ─── Theme ────────────────────────────────────────────────────────────────────
ipcMain.handle('theme:get', () =>
  nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
)
ipcMain.handle('theme:set', (_e, theme: 'dark' | 'light' | 'system') => {
  nativeTheme.themeSource = theme
})