import Database from 'better-sqlite3'

export function initializeDatabase(db: Database.Database): void {
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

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

      -- Materials & Technique
      materials             TEXT,
      materials_provenance  TEXT,
      technique             TEXT,
      work_time_hours       REAL,
      production_process    TEXT,

      -- Physical
      height_cm             REAL,
      width_cm              REAL,
      depth_cm              REAL,
      weight_kg             REAL,
      colors                TEXT,
      variants              TEXT,
      condition             TEXT DEFAULT 'Nuovo',

      -- Media notes
      photo_notes           TEXT,
      video_url             TEXT,
      drawings_notes        TEXT,

      -- Story
      narrative_description TEXT,
      inspiration           TEXT,
      craft_tradition       TEXT,
      cultural_meaning      TEXT,
      awards                TEXT,

      -- Commercial
      price                 REAL,
      currency              TEXT DEFAULT 'EUR',
      availability          TEXT DEFAULT 'Pezzo unico',
      quantity              INTEGER DEFAULT 1,
      sales_channels        TEXT,
      shipping_notes        TEXT,
      shipping_cost_pct     REAL,

      -- Authenticity
      certificate           INTEGER DEFAULT 0,
      signature             TEXT,
      serial_number         TEXT,
      edition_limited       TEXT,
      documents_notes       TEXT,

      -- Maintenance
      care_instructions     TEXT,
      material_sensitivity  TEXT,
      cleaning_method       TEXT,
      restoration_possible  INTEGER DEFAULT 0,

      -- Metadata
      style                 TEXT,
      geographic_area       TEXT,
      period_collection     TEXT,

      -- System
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
      event_type  TEXT,  -- 'exhibition' | 'sale' | 'collection' | 'storage'
      event_name  TEXT,
      location    TEXT,
      date_from   TEXT,
      date_to     TEXT,
      notes       TEXT
    );

    CREATE TABLE IF NOT EXISTS catalogs (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      title        TEXT NOT NULL,
      subtitle     TEXT,
      cover_color  TEXT DEFAULT '#C97D3A',
      layout       TEXT DEFAULT '1-per-page',
      include_prices  INTEGER DEFAULT 1,
      include_qr      INTEGER DEFAULT 1,
      include_index   INTEGER DEFAULT 0,
      created_at   TEXT DEFAULT (datetime('now')),
      updated_at   TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS catalog_works (
      catalog_id  INTEGER NOT NULL REFERENCES catalogs(id) ON DELETE CASCADE,
      work_id     INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
      position    INTEGER DEFAULT 0,
      PRIMARY KEY (catalog_id, work_id)
    );

    -- Full-text search virtual table
    CREATE VIRTUAL TABLE IF NOT EXISTS works_fts USING fts5(
      title, materials, technique, tags, description,
      content='works', content_rowid='id'
    );

    -- Triggers to keep FTS in sync
    CREATE TRIGGER IF NOT EXISTS works_ai AFTER INSERT ON works BEGIN
      INSERT INTO works_fts(rowid, title, materials, technique, description)
      VALUES (new.id, new.title, new.materials, new.technique, new.narrative_description);
    END;

    CREATE TRIGGER IF NOT EXISTS works_au AFTER UPDATE ON works BEGIN
      INSERT INTO works_fts(works_fts, rowid, title, materials, technique, description)
      VALUES ('delete', old.id, old.title, old.materials, old.technique, old.narrative_description);
      INSERT INTO works_fts(rowid, title, materials, technique, description)
      VALUES (new.id, new.title, new.materials, new.technique, new.narrative_description);
    END;

    CREATE TRIGGER IF NOT EXISTS works_ad AFTER DELETE ON works BEGIN
      INSERT INTO works_fts(works_fts, rowid, title, materials, technique, description)
      VALUES ('delete', old.id, old.title, old.materials, old.technique, old.narrative_description);
    END;
  `)
}