export interface CraftBookAPI {
  works: {
    getAll: (filters?: object) => Promise<any[]>
    getById: (id: number) => Promise<any>
    create: (work: object, tags: string[]) => Promise<number>
    update: (id: number, work: object, tags?: string[]) => Promise<boolean>
    delete: (id: number) => Promise<boolean>
    getStats: () => Promise<any>
    generateSKU: (category?: string) => Promise<string>
  }
  images: {
    upload: (workId: number, filePaths: string[]) => Promise<any[]>
    selectFiles: () => Promise<string[]>
    updatePositions: (images: object[]) => Promise<boolean>
    setPrimary: (workId: number, imageId: number) => Promise<boolean>
    delete: (id: number, filePath: string) => Promise<boolean>
    toBase64: (filePath: string) => Promise<string | null>
  }
  tags: {
    getAll: () => Promise<{ tag: string; count: number }[]>
  }
  catalogs: {
    getAll: () => Promise<any[]>
    getById: (id: number) => Promise<any>
    create: (catalog: object, workIds: number[]) => Promise<number>
    update: (id: number, catalog: object, workIds?: number[]) => Promise<boolean>
    delete: (id: number) => Promise<boolean>
  }
  settings: {
    get: (key: string) => Promise<any>
    set: (key: string, value: unknown) => Promise<boolean>
    getAll: () => Promise<Record<string, any>>
    uploadLogo: () => Promise<string | null>
  }
  provenance: {
    getByWork: (workId: number) => Promise<any[]>
    add: (entry: object) => Promise<number>
    delete: (id: number) => Promise<boolean>
  }
  backup: {
    create: () => Promise<string | null>
    restore: () => Promise<boolean>
  }
  export: {
    showSaveDialog: (options: object) => Promise<string | undefined>
    writeFile: (filePath: string, data: string | ArrayBuffer) => Promise<boolean>
    openFile: (filePath: string) => Promise<void>
    csv: (works: object[]) => Promise<string | null>
  }
  import: {
    selectCSV: () => Promise<string | null>
  }
  theme: {
    get: () => Promise<string>
    set: (theme: string) => Promise<void>
  }
}