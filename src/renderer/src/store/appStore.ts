import { create } from 'zustand'
import { Work, Catalog, AppSettings, WorkFilters, Stats } from '../types'

interface AppState {
  works:            Work[]
  catalogs:         Catalog[]
  stats:            Stats | null
  settings:         AppSettings | null
  allTags:          { tag: string; count: number }[]
  filters:          WorkFilters
  viewMode:         'grid' | 'list'
  loading:          boolean
  presentationMode: boolean
  // ← NEW: dedicated language state for reactive re-renders
  currentLang:      'it' | 'en'

  setWorks:            (works: Work[]) => void
  setCatalogs:         (catalogs: Catalog[]) => void
  setStats:            (stats: Stats) => void
  setSettings:         (settings: AppSettings) => void
  setAllTags:          (tags: { tag: string; count: number }[]) => void
  setFilters:          (filters: Partial<WorkFilters>) => void
  setViewMode:         (mode: 'grid' | 'list') => void
  setLoading:          (loading: boolean) => void
  setPresentationMode: (mode: boolean) => void
  // ← NEW
  setCurrentLang:      (lang: 'it' | 'en') => void

  loadWorks:    (filters?: WorkFilters) => Promise<void>
  loadStats:    () => Promise<void>
  loadSettings: () => Promise<void>
  loadTags:     () => Promise<void>
  saveSettings: (settings: AppSettings) => Promise<void>
}

export const useAppStore = create<AppState>((set, get) => ({
  works:            [],
  catalogs:         [],
  stats:            null,
  settings:         null,
  allTags:          [],
  filters:          { sortBy: 'created', sortDir: 'desc' },
  viewMode:         'grid',
  loading:          false,
  presentationMode: false,
  currentLang:      'it',   // ← initialized to IT, updated on load

  setWorks:            (works)   => set({ works }),
  setCatalogs:         (catalogs)=> set({ catalogs }),
  setStats:            (stats)   => set({ stats }),
  setSettings:         (settings)=> set({ settings }),
  setAllTags:          (tags)    => set({ allTags: tags }),
  setFilters:          (filters) => set(state => ({ filters: { ...state.filters, ...filters } })),
  setViewMode:         (viewMode)=> set({ viewMode }),
  setLoading:          (loading) => set({ loading }),
  setPresentationMode: (presentationMode) => set({ presentationMode }),
  setCurrentLang:      (lang)    => set({ currentLang: lang }),   // ← NEW

  loadWorks: async (filters) => {
    set({ loading: true })
    try {
      const f     = filters || get().filters
      const works = await window.craftbook.works.getAll(f)
      set({ works })
    } finally {
      set({ loading: false })
    }
  },

  loadStats: async () => {
    const stats = await window.craftbook.works.getStats()
    set({ stats })
  },

  loadSettings: async () => {
    const all      = await window.craftbook.settings.getAll()
    const lang     = (all.language as 'it' | 'en') || 'it'
    const settings: AppSettings = {
      profile:      all.profile || {
        name: '', studio: '', specialization: '', website: '',
        email: '', phone: '', address: '', signature_text: '',
      },
      theme:        all.theme    || 'dark',
      language:     lang,
      backup_path:  all.backup_path,
      last_backup:  all.last_backup,
      auto_backup:  all.auto_backup  ?? false,
      currency:     all.currency     || 'EUR',
      date_format:  all.date_format  || 'DD/MM/YYYY',
    }
    // ← Sync currentLang whenever settings load
    set({ settings, currentLang: lang })
  },

  loadTags: async () => {
    const tags = await window.craftbook.tags.getAll()
    set({ allTags: tags })
  },

  saveSettings: async (settings) => {
    for (const [key, value] of Object.entries(settings)) {
      await window.craftbook.settings.set(key, value)
    }
    // ← Also update currentLang when saving
    set({ settings, currentLang: settings.language || 'it' })
  },
}))