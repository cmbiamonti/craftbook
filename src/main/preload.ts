import { contextBridge, ipcRenderer } from 'electron'

// ─── Interfaces locali (usate sia qui che esportate) ──────────────────────────

interface WorkFilters {
  category?: string
  status?: string
  search?: string
  tag?: string
  sortBy?: string
  sortDir?: string
}

interface StatsResult {
  total: number
  available: number
  sold: number
  catalogs: number
  categories: Array<{ category: string; count: number }>
}

export interface CraftBookAPI {
  works: {
    getAll:      (filters?: WorkFilters) => Promise<unknown[]>
    getById:     (id: number) => Promise<unknown>
    create:      (work: object, tags: string[]) => Promise<number>
    update:      (id: number, work: object, tags?: string[]) => Promise<boolean>
    delete:      (id: number) => Promise<boolean>
    getStats:    () => Promise<StatsResult>
    generateSKU: (category?: string) => Promise<string>
  }
  images: {
    upload:          (workId: number, filePaths: string[]) => Promise<unknown[]>
    selectFiles:     () => Promise<string[]>
    updatePositions: (images: Array<{ id: number; position: number }>) => Promise<boolean>
    setPrimary:      (workId: number, imageId: number) => Promise<boolean>
    delete:          (id: number, filePath: string) => Promise<boolean>
    toBase64:        (filePath: string) => Promise<string | null>
  }
  tags: {
    getAll: () => Promise<Array<{ tag: string; count: number }>>
  }
  catalogs: {
    getAll:  () => Promise<unknown[]>
    getById: (id: number) => Promise<unknown>
    create:  (catalog: object, workIds: number[]) => Promise<number>
    update:  (id: number, catalog: object, workIds?: number[]) => Promise<boolean>
    delete:  (id: number) => Promise<boolean>
  }
  settings: {
    get:        (key: string) => Promise<unknown>
    set:        (key: string, value: unknown) => Promise<boolean>
    getAll:     () => Promise<Record<string, unknown>>
    uploadLogo: () => Promise<string | null>
  }
  provenance: {
    getByWork: (workId: number) => Promise<unknown[]>
    add:       (entry: object) => Promise<number>
    delete:    (id: number) => Promise<boolean>
  }
  backup: {
    create:  () => Promise<string | null>
    restore: () => Promise<boolean>
  }
  export: {
    showSaveDialog: (options: object) => Promise<string | undefined>
    writeFile:      (filePath: string, data: string | ArrayBuffer) => Promise<boolean>
    openFile:       (filePath: string) => Promise<void>
    csv:            (works: object[]) => Promise<string | null>
  }
  import: {
    selectCSV: () => Promise<string | null>
  }
  theme: {
    get: () => Promise<string>
    set: (theme: string) => Promise<void>
  }
}

// ─── Implementazione API ──────────────────────────────────────────────────────
const api: CraftBookAPI = {
  works: {
    getAll:      (filters?) =>
      ipcRenderer.invoke('works:getAll', filters),
    getById:     (id) =>
      ipcRenderer.invoke('works:getById', id),
    create:      (work, tags) =>
      ipcRenderer.invoke('works:create', work, tags),
    update:      (id, work, tags?) =>
      ipcRenderer.invoke('works:update', id, work, tags),
    delete:      (id) =>
      ipcRenderer.invoke('works:delete', id),
    getStats:    () =>
      ipcRenderer.invoke('works:getStats'),
    generateSKU: (category?) =>
      ipcRenderer.invoke('works:generateSKU', category),
  },

  images: {
    upload:          (workId, filePaths) =>
      ipcRenderer.invoke('images:upload', workId, filePaths),
    selectFiles:     () =>
      ipcRenderer.invoke('images:selectFiles'),
    updatePositions: (images) =>
      ipcRenderer.invoke('images:updatePositions', images),
    setPrimary:      (workId, imageId) =>
      ipcRenderer.invoke('images:setPrimary', workId, imageId),
    delete:          (id, filePath) =>
      ipcRenderer.invoke('images:delete', id, filePath),
    toBase64:        (filePath) =>
      ipcRenderer.invoke('images:toBase64', filePath),
  },

  tags: {
    getAll: () =>
      ipcRenderer.invoke('tags:getAll'),
  },

  catalogs: {
    getAll:  () =>
      ipcRenderer.invoke('catalogs:getAll'),
    getById: (id) =>
      ipcRenderer.invoke('catalogs:getById', id),
    create:  (catalog, workIds) =>
      ipcRenderer.invoke('catalogs:create', catalog, workIds),
    update:  (id, catalog, workIds?) =>
      ipcRenderer.invoke('catalogs:update', id, catalog, workIds),
    delete:  (id) =>
      ipcRenderer.invoke('catalogs:delete', id),
  },

  settings: {
    get:        (key) =>
      ipcRenderer.invoke('settings:get', key),
    set:        (key, value) =>
      ipcRenderer.invoke('settings:set', key, value),
    getAll:     () =>
      ipcRenderer.invoke('settings:getAll'),
    uploadLogo: () =>
      ipcRenderer.invoke('settings:uploadLogo'),
  },

  provenance: {
    getByWork: (workId) =>
      ipcRenderer.invoke('provenance:getByWork', workId),
    add:       (entry) =>
      ipcRenderer.invoke('provenance:add', entry),
    delete:    (id) =>
      ipcRenderer.invoke('provenance:delete', id),
  },

  backup: {
    create:  () =>
      ipcRenderer.invoke('backup:create'),
    restore: () =>
      ipcRenderer.invoke('backup:restore'),
  },

  export: {
    showSaveDialog: (options) =>
      ipcRenderer.invoke('export:showSaveDialog', options),
    writeFile:      (filePath, data) =>
      ipcRenderer.invoke('export:writeFile', filePath, data),
    openFile:       (filePath) =>
      ipcRenderer.invoke('export:openFile', filePath),
    csv:            (works) =>
      ipcRenderer.invoke('export:csv', works),
  },

  import: {
    selectCSV: () =>
      ipcRenderer.invoke('import:selectCSV'),
  },

  theme: {
    get: () =>
      ipcRenderer.invoke('theme:get'),
    set: (theme) =>
      ipcRenderer.invoke('theme:set', theme),
  },
}

// ─── Esponi al renderer via contextBridge ─────────────────────────────────────
contextBridge.exposeInMainWorld('craftbook', api)