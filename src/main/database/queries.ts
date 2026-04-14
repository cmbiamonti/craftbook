import Database from 'better-sqlite3'

export interface Work {
  id?: number
  title: string
  sku?: string
  author?: string
  creation_date?: string
  production_place?: string
  category?: string
  object_type?: string
  materials?: string
  materials_provenance?: string
  technique?: string
  work_time_hours?: number
  production_process?: string
  height_cm?: number
  width_cm?: number
  depth_cm?: number
  weight_kg?: number
  colors?: string
  variants?: string
  condition?: string
  photo_notes?: string
  video_url?: string
  drawings_notes?: string
  narrative_description?: string
  inspiration?: string
  craft_tradition?: string
  cultural_meaning?: string
  awards?: string
  price?: number
  currency?: string
  availability?: string
  quantity?: number
  sales_channels?: string
  shipping_notes?: string
  shipping_cost_pct?: number
  certificate?: number
  signature?: string
  serial_number?: string
  edition_limited?: string
  documents_notes?: string
  care_instructions?: string
  material_sensitivity?: string
  cleaning_method?: string
  restoration_possible?: number
  style?: string
  geographic_area?: string
  period_collection?: string
  status?: string
  created_at?: string
  updated_at?: string
  // Joined fields
  images?: WorkImage[]
  tags?: string[]
}

export interface WorkImage {
  id?: number
  work_id: number
  path: string
  is_primary: number
  position: number
  caption?: string
}

export interface Catalog {
  id?: number
  title: string
  subtitle?: string
  cover_color?: string
  layout?: string
  include_prices?: number
  include_qr?: number
  include_index?: number
  works?: Work[]
}

export function createWorkQueries(db: Database.Database) {
  return {
    getAll: (filters?: {
      category?: string
      status?: string
      search?: string
      tag?: string
      sortBy?: string
      sortDir?: string
    }) => {
      let query = `
        SELECT w.*, 
          GROUP_CONCAT(DISTINCT wt.tag) as tags_concat,
          (SELECT path FROM work_images WHERE work_id = w.id AND is_primary = 1 LIMIT 1) as primary_image
        FROM works w
        LEFT JOIN work_tags wt ON wt.work_id = w.id
      `
      const conditions: string[] = []
      const params: unknown[] = []

      if (filters?.category) {
        conditions.push('w.category = ?')
        params.push(filters.category)
      }
      if (filters?.status) {
        conditions.push('w.status = ?')
        params.push(filters.status)
      }
      if (filters?.tag) {
        conditions.push('wt.tag = ?')
        params.push(filters.tag)
      }
      if (filters?.search) {
        conditions.push(`w.id IN (
          SELECT rowid FROM works_fts WHERE works_fts MATCH ?
        )`)
        params.push(filters.search + '*')
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ')
      }

      query += ' GROUP BY w.id'

      const sortMap: Record<string, string> = {
        title: 'w.title',
        date: 'w.creation_date',
        price: 'w.price',
        created: 'w.created_at',
        category: 'w.category'
      }
      const sortCol = sortMap[filters?.sortBy || 'created'] || 'w.created_at'
      const sortDir = filters?.sortDir === 'asc' ? 'ASC' : 'DESC'
      query += ` ORDER BY ${sortCol} ${sortDir}`

      const rows = db.prepare(query).all(...params) as (Work & { tags_concat: string; primary_image: string })[]
      return rows.map(row => ({
        ...row,
        tags: row.tags_concat ? row.tags_concat.split(',') : []
      }))
    },

    getById: (id: number) => {
      const work = db.prepare('SELECT * FROM works WHERE id = ?').get(id) as Work
      if (!work) return null

      const images = db.prepare(
        'SELECT * FROM work_images WHERE work_id = ? ORDER BY position ASC'
      ).all(id) as WorkImage[]

      const tags = db.prepare(
        'SELECT tag FROM work_tags WHERE work_id = ?'
      ).all(id) as { tag: string }[]

      const provenance = db.prepare(
        'SELECT * FROM provenance WHERE work_id = ? ORDER BY date_from DESC'
      ).all(id)

      return {
        ...work,
        images,
        tags: tags.map(t => t.tag),
        provenance
      }
    },

    create: (work: Work) => {
      const stmt = db.prepare(`
        INSERT INTO works (
          title, sku, author, creation_date, production_place, category, object_type,
          materials, materials_provenance, technique, work_time_hours, production_process,
          height_cm, width_cm, depth_cm, weight_kg, colors, variants, condition,
          photo_notes, video_url, drawings_notes,
          narrative_description, inspiration, craft_tradition, cultural_meaning, awards,
          price, currency, availability, quantity, sales_channels, shipping_notes, shipping_cost_pct,
          certificate, signature, serial_number, edition_limited, documents_notes,
          care_instructions, material_sensitivity, cleaning_method, restoration_possible,
          style, geographic_area, period_collection, status
        ) VALUES (
          @title, @sku, @author, @creation_date, @production_place, @category, @object_type,
          @materials, @materials_provenance, @technique, @work_time_hours, @production_process,
          @height_cm, @width_cm, @depth_cm, @weight_kg, @colors, @variants, @condition,
          @photo_notes, @video_url, @drawings_notes,
          @narrative_description, @inspiration, @craft_tradition, @cultural_meaning, @awards,
          @price, @currency, @availability, @quantity, @sales_channels, @shipping_notes, @shipping_cost_pct,
          @certificate, @signature, @serial_number, @edition_limited, @documents_notes,
          @care_instructions, @material_sensitivity, @cleaning_method, @restoration_possible,
          @style, @geographic_area, @period_collection, @status
        )
      `)
      const result = stmt.run(work)
      return result.lastInsertRowid as number
    },

    update: (id: number, work: Partial<Work>) => {
      const fields = Object.keys(work)
        .filter(k => !['id', 'images', 'tags', 'provenance'].includes(k))
        .map(k => `${k} = @${k}`)
        .join(', ')

      if (!fields) return

      db.prepare(`
        UPDATE works SET ${fields}, updated_at = datetime('now') WHERE id = @id
      `).run({ ...work, id })
    },

    delete: (id: number) => {
      db.prepare('DELETE FROM works WHERE id = ?').run(id)
    },

    getStats: () => {
      const total = (db.prepare('SELECT COUNT(*) as count FROM works').get() as { count: number }).count
      const available = (db.prepare("SELECT COUNT(*) as count FROM works WHERE status = 'available'").get() as { count: number }).count
      const sold = (db.prepare("SELECT COUNT(*) as count FROM works WHERE status = 'sold'").get() as { count: number }).count
      const catalogs = (db.prepare('SELECT COUNT(*) as count FROM catalogs').get() as { count: number }).count
      const categories = db.prepare(
        "SELECT category, COUNT(*) as count FROM works WHERE category IS NOT NULL GROUP BY category ORDER BY count DESC"
      ).all() as { category: string; count: number }[]

      return { total, available, sold, catalogs, categories }
    },

    generateSKU: (category?: string) => {
      const prefix = category ? category.substring(0, 2).toUpperCase() : 'CB'
      const year = new Date().getFullYear()
      const last = db.prepare(
        "SELECT sku FROM works WHERE sku LIKE ? ORDER BY id DESC LIMIT 1"
      ).get(`${prefix}-${year}-%`) as { sku: string } | undefined

      let num = 1
      if (last?.sku) {
        const parts = last.sku.split('-')
        num = parseInt(parts[parts.length - 1]) + 1
      }
      return `${prefix}-${year}-${String(num).padStart(4, '0')}`
    }
  }
}

export function createImageQueries(db: Database.Database) {
  return {
    addImage: (image: WorkImage) => {
      return db.prepare(`
        INSERT INTO work_images (work_id, path, is_primary, position, caption)
        VALUES (@work_id, @path, @is_primary, @position, @caption)
      `).run(image).lastInsertRowid as number
    },

    updatePositions: (images: { id: number; position: number }[]) => {
      const stmt = db.prepare('UPDATE work_images SET position = ? WHERE id = ?')
      const updateMany = db.transaction((imgs: { id: number; position: number }[]) => {
        for (const img of imgs) stmt.run(img.position, img.id)
      })
      updateMany(images)
    },

    setPrimary: (workId: number, imageId: number) => {
      db.prepare('UPDATE work_images SET is_primary = 0 WHERE work_id = ?').run(workId)
      db.prepare('UPDATE work_images SET is_primary = 1 WHERE id = ?').run(imageId)
    },

    deleteImage: (id: number) => {
      db.prepare('DELETE FROM work_images WHERE id = ?').run(id)
    },

    getByWork: (workId: number) => {
      return db.prepare(
        'SELECT * FROM work_images WHERE work_id = ? ORDER BY position ASC'
      ).all(workId) as WorkImage[]
    }
  }
}

export function createTagQueries(db: Database.Database) {
  return {
    setTags: (workId: number, tags: string[]) => {
      db.prepare('DELETE FROM work_tags WHERE work_id = ?').run(workId)
      const stmt = db.prepare('INSERT INTO work_tags (work_id, tag) VALUES (?, ?)')
      const insertMany = db.transaction((t: string[]) => {
        for (const tag of t) stmt.run(workId, tag.trim().toLowerCase())
      })
      insertMany(tags)
    },

    getAllTags: () => {
      return db.prepare(
        'SELECT tag, COUNT(*) as count FROM work_tags GROUP BY tag ORDER BY count DESC'
      ).all() as { tag: string; count: number }[]
    }
  }
}

export function createCatalogQueries(db: Database.Database) {
  return {
    getAll: () => db.prepare('SELECT * FROM catalogs ORDER BY updated_at DESC').all() as Catalog[],

    getById: (id: number) => {
      const catalog = db.prepare('SELECT * FROM catalogs WHERE id = ?').get(id) as Catalog
      if (!catalog) return null
      const works = db.prepare(`
        SELECT w.*, wi.path as primary_image
        FROM works w
        JOIN catalog_works cw ON cw.work_id = w.id
        LEFT JOIN work_images wi ON wi.work_id = w.id AND wi.is_primary = 1
        WHERE cw.catalog_id = ?
        ORDER BY cw.position ASC
      `).all(id) as Work[]
      return { ...catalog, works }
    },

    create: (catalog: Catalog) => {
      const result = db.prepare(`
        INSERT INTO catalogs (title, subtitle, cover_color, layout, include_prices, include_qr, include_index)
        VALUES (@title, @subtitle, @cover_color, @layout, @include_prices, @include_qr, @include_index)
      `).run(catalog)
      return result.lastInsertRowid as number
    },

    update: (id: number, catalog: Partial<Catalog>) => {
      const fields = Object.keys(catalog)
        .filter(k => !['id', 'works'].includes(k))
        .map(k => `${k} = @${k}`)
        .join(', ')
      if (!fields) return
      db.prepare(`UPDATE catalogs SET ${fields}, updated_at = datetime('now') WHERE id = @id`).run({ ...catalog, id })
    },

    setWorks: (catalogId: number, workIds: number[]) => {
      db.prepare('DELETE FROM catalog_works WHERE catalog_id = ?').run(catalogId)
      const stmt = db.prepare('INSERT INTO catalog_works (catalog_id, work_id, position) VALUES (?, ?, ?)')
      const insert = db.transaction((ids: number[]) => {
        ids.forEach((id, pos) => stmt.run(catalogId, id, pos))
      })
      insert(workIds)
    },

    delete: (id: number) => {
      db.prepare('DELETE FROM catalogs WHERE id = ?').run(id)
    }
  }
}

export function createSettingsQueries(db: Database.Database) {
  return {
    get: (key: string) => {
      const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined
      return row ? JSON.parse(row.value) : null
    },

    set: (key: string, value: unknown) => {
      db.prepare(`
        INSERT INTO settings (key, value) VALUES (?, ?)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `).run(key, JSON.stringify(value))
    },

    getAll: () => {
      const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
      return Object.fromEntries(rows.map(r => [r.key, JSON.parse(r.value)]))
    }
  }
}

export function createProvenanceQueries(db: Database.Database) {
  return {
    getByWork: (workId: number) => {
      return db.prepare('SELECT * FROM provenance WHERE work_id = ? ORDER BY date_from DESC').all(workId)
    },
    add: (entry: {
      work_id: number
      owner_name?: string
      event_type?: string
      event_name?: string
      location?: string
      date_from?: string
      date_to?: string
      notes?: string
    }) => {
      return db.prepare(`
        INSERT INTO provenance (work_id, owner_name, event_type, event_name, location, date_from, date_to, notes)
        VALUES (@work_id, @owner_name, @event_type, @event_name, @location, @date_from, @date_to, @notes)
      `).run(entry).lastInsertRowid as number
    },
    delete: (id: number) => {
      db.prepare('DELETE FROM provenance WHERE id = ?').run(id)
    }
  }
}