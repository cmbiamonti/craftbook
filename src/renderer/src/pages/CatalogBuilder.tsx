import React, { useEffect, useState, useMemo, useRef } from 'react'
import { Search, BookOpen, Trash2, Eye, ChevronDown, ChevronUp } from 'lucide-react'
import { Work, Catalog, ArtisanProfile } from '../types'
import { useAppStore }     from '../store/appStore'
import { useTranslations } from '../i18n'
import { exportCatalogPDF } from '../utils/catalogExport'
import { Button }          from '../components/shared/Button'
import { Input }           from '../components/shared/Input'
import { clsx }            from 'clsx'
import toast               from 'react-hot-toast'

const COVER_COLORS = ['#C97D3A', '#1c1917', '#2d4a3e', '#8b7355', '#4a3728', '#6b4c2a']

export const CatalogBuilderPage: React.FC = () => {
  const { settings } = useAppStore()
  const lang = settings?.language || 'it'
  const t    = useTranslations(lang)

  const [allWorks,      setAllWorks]      = useState<Work[]>([])
  const [selectedIds,   setSelectedIds]   = useState<Set<number>>(new Set())
  const [searchFilter,  setSearchFilter]  = useState('')
  const [catalogTitle,  setCatalogTitle]  = useState(
    lang === 'it' ? 'Collezione ' + new Date().getFullYear()
                  : 'Collection '  + new Date().getFullYear()
  )
  const [coverColor,    setCoverColor]    = useState(COVER_COLORS[0])
  const [layout,        setLayout]        = useState('1-per-page')
  const [includePrices, setIncludePrices] = useState(true)
  const [includeQR,     setIncludeQR]     = useState(true)
  const [includeIndex,  setIncludeIndex]  = useState(false)
  const [generating,    setGenerating]    = useState(false)
  const [savedCatalogs, setSavedCatalogs] = useState<Catalog[]>([])

  // ── Preview scroll state ────────────────────────────────────────────────
  // Track whether the sheets section is expanded to show all works
  const [sheetsExpanded, setSheetsExpanded] = useState(false)
  const previewScrollRef = useRef<HTMLDivElement>(null)

  // When selectedIds changes and grows beyond 6, auto-expand
  useEffect(() => {
    if (selectedIds.size > 6) setSheetsExpanded(true)
  }, [selectedIds.size])

  // ── Localised strings ───────────────────────────────────────────────────
  const loc = {
    deselectAll:      lang === 'it' ? 'Deseleziona tutto'    : 'Deselect all',
    workSheets:       lang === 'it' ? 'Schede opere'          : 'Work sheets',
    selectHint:       lang === 'it' ? 'Seleziona le opere da includere nel catalogo'
                                    : 'Select works to include in the catalog',
    moreWorks:        (n: number) => lang === 'it' ? `+ ${n} altre opere` : `+ ${n} more works`,
    contactsPageLabel: lang === 'it' ? 'Pagina contatti artigiano' : 'Artisan contacts page',
    livePreview:      lang === 'it'
      ? 'Anteprima live: si aggiorna al volo mentre selezioni opere e opzioni.'
      : 'Live preview: updates as you select works and options.',
    workSingular:     lang === 'it' ? 'opera selezionata'    : 'work selected',
    workPlural:       lang === 'it' ? 'opere selezionate'    : 'works selected',
    catalogSaved:     lang === 'it' ? 'Catalogo salvato'     : 'Catalog saved',
    catalogLoaded:    (name: string) => lang === 'it'
      ? `Catalogo "${name}" caricato`
      : `Catalog "${name}" loaded`,
    pdfGenerated:     lang === 'it' ? 'PDF generato'         : 'PDF generated',
    pdfError:         lang === 'it' ? 'Errore generazione PDF' : 'PDF generation error',
    selectAtLeastOne: lang === 'it' ? 'Seleziona almeno una opera' : 'Select at least one work',
    defaultTitle:     lang === 'it' ? 'Titolo catalogo'      : 'Catalog title',
    showAll:          lang === 'it' ? 'Mostra tutte'         : 'Show all',
    showLess:         lang === 'it' ? 'Riduci'               : 'Collapse',
    coverPage:        lang === 'it' ? 'Copertina'            : 'Cover',
    indexPage:        lang === 'it' ? 'Indice'               : 'Index',
    contactsPage:     lang === 'it' ? 'Pagina contatti'      : 'Contacts page',
    page:             lang === 'it' ? 'p.'                   : 'p.',
  }

  useEffect(() => {
    window.craftbook.works.getAll({}).then(w => setAllWorks(w as Work[]))
    window.craftbook.catalogs.getAll().then(c => setSavedCatalogs(c as Catalog[]))
  }, [])

  // ── Filtered & selected works ───────────────────────────────────────────
  const filteredWorks = useMemo(() =>
    allWorks.filter(w =>
      !searchFilter ||
      w.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (w.category?.toLowerCase() ?? '').includes(searchFilter.toLowerCase())
    ),
    [allWorks, searchFilter]
  )

  const selectedWorks = allWorks.filter(w => w.id != null && selectedIds.has(w.id))

  // ── Selection helpers ───────────────────────────────────────────────────
  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const selectAll = () => {
    setSelectedIds(
      selectedIds.size === filteredWorks.length
        ? new Set()
        : new Set(filteredWorks.map(w => w.id!).filter(Boolean))
    )
  }

  // ── Page count helper ───────────────────────────────────────────────────
  const estimatedPages = () => {
    const perPage = layout === '2-per-page' ? 2 : layout === 'compact' ? 4 : 1
    return 1 + (includeIndex ? 1 : 0) + Math.ceil(selectedIds.size / perPage) + 1
  }

  // Cols for the preview grid
  const gridCols = layout === 'compact' ? 3 : 2

  // How many works to show in preview (all when expanded, 6 when collapsed)
  const worksToShow = sheetsExpanded ? selectedWorks : selectedWorks.slice(0, 6)
  const hasMore     = selectedWorks.length > 6

  // ── Handlers ────────────────────────────────────────────────────────────
  const handleSaveCatalog = async () => {
    const catalog: Catalog = {
      title:          catalogTitle,
      cover_color:    coverColor,
      layout,
      include_prices: includePrices ? 1 : 0,
      include_qr:     includeQR     ? 1 : 0,
      include_index:  includeIndex  ? 1 : 0,
    }
    await window.craftbook.catalogs.create(catalog, Array.from(selectedIds))
    toast.success(loc.catalogSaved)
    const updated = await window.craftbook.catalogs.getAll()
    setSavedCatalogs(updated as Catalog[])
  }

  const handleGeneratePDF = async () => {
    if (selectedIds.size === 0) { toast.error(loc.selectAtLeastOne); return }
    setGenerating(true)
    try {
      await exportCatalogPDF({
        title: catalogTitle,
        works: selectedWorks,
        coverColor,
        layout,
        includePrices,
        includeQR,
        includeIndex,
        profile: settings?.profile,
        lang,
      })
      toast.success(loc.pdfGenerated)
    } catch (err) {
      toast.error(loc.pdfError)
      console.error(err)
    } finally {
      setGenerating(false)
    }
  }

  const handleLoadCatalog = async (catalogId: number) => {
    const cat = await window.craftbook.catalogs.getById(catalogId) as Catalog & { works?: Work[] }
    if (!cat) return
    setCatalogTitle(cat.title)
    setCoverColor(cat.cover_color  || COVER_COLORS[0])
    setLayout(cat.layout           || '1-per-page')
    setIncludePrices(cat.include_prices === 1)
    setIncludeQR(cat.include_qr         === 1)
    setIncludeIndex(cat.include_index   === 1)
    if (cat.works) {
      setSelectedIds(new Set(cat.works.map(w => w.id!).filter(Boolean)))
    }
    toast.success(loc.catalogLoaded(cat.title))
  }

  // ── Render ──────────────────────────────────────────────────────────────
  return (
    <div className="p-6 max-w-7xl mx-auto">

      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-serif font-semibold" style={{ color: 'var(--text-primary)' }}>
          {t.catalog.title}
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          {t.catalog.subtitle}
        </p>
      </div>

      {/*
        Two-column layout.
        KEY CHANGE: both columns use `h-full` and the outer wrapper
        uses `items-start` with `sticky` positioning on the left panel
        so that the right preview panel can grow freely and scroll.
      */}
      <div className="flex gap-6 items-start">

        {/* ── Left panel — sticky so it doesn't scroll away ──────────── */}
        <div
          className="w-80 flex-shrink-0 space-y-4"
          style={{ position: 'sticky', top: '1.5rem' }}
        >

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500" />
            <input
              value={searchFilter}
              onChange={e => setSearchFilter(e.target.value)}
              placeholder={t.catalog.filter}
              className="w-full bg-stone-800 border border-stone-600 rounded-xl pl-9 pr-4 py-2
                         text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none
                         focus:border-craft-500 focus:ring-2 focus:ring-craft-500/20"
            />
          </div>

          {/* Select all row */}
          <div className="flex items-center justify-between">
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {t.catalog.selectWorks}
            </p>
            <button
              onClick={selectAll}
              className="text-xs transition-colors"
              style={{ color: 'var(--accent)' }}
            >
              {selectedIds.size === filteredWorks.length ? loc.deselectAll : t.catalog.selectAll}
            </button>
          </div>

          {/* Works list — fixed height, scrollable */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
            {filteredWorks.map(work => (
              <div
                key={work.id}
                onClick={() => work.id != null && toggleSelect(work.id)}
                className={clsx(
                  'flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all',
                  work.id != null && selectedIds.has(work.id)
                    ? 'bg-stone-700/80 border-craft-600/60 shadow-sm'
                    : 'bg-stone-800/60 border-stone-700 hover:border-stone-500'
                )}
              >
                <div className={clsx(
                  'w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors',
                  work.id != null && selectedIds.has(work.id)
                    ? 'bg-craft-600 border-craft-600'
                    : 'border-stone-500'
                )}>
                  {work.id != null && selectedIds.has(work.id) && (
                    <span className="text-white text-[10px] font-bold">✓</span>
                  )}
                </div>
                <div className="w-8 h-8 rounded-lg bg-stone-900 overflow-hidden flex-shrink-0">
                  {work.primary_image ? (
                    <img src={`file://${work.primary_image}`} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sm">🏺</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-stone-200 truncate">{work.title}</p>
                  <p className="text-xs text-stone-500">
                    {work.category}{work.price ? ` · ${work.currency} ${work.price}` : ''}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Config section */}
          <div className="space-y-3 border-t border-stone-700 pt-4">
            <Input
              label={t.catalog.catalogTitle}
              value={catalogTitle}
              onChange={e => setCatalogTitle(e.target.value)}
            />

            {/* Cover color */}
            <div>
              <label className="text-xs font-semibold tracking-wider text-stone-400 uppercase mb-2 block">
                {t.catalog.coverColor}
              </label>
              <div className="flex gap-2">
                {COVER_COLORS.map(color => (
                  <button
                    key={color}
                    onClick={() => setCoverColor(color)}
                    className={clsx(
                      'w-7 h-7 rounded-lg border-2 transition-all',
                      coverColor === color ? 'border-white scale-110' : 'border-transparent'
                    )}
                    style={{ backgroundColor: color }}
                    aria-label={color}
                  />
                ))}
              </div>
            </div>

            {/* Layout */}
            <div>
              <label className="text-xs font-semibold tracking-wider text-stone-400 uppercase mb-2 block">
                {t.catalog.layout}
              </label>
              <select
                value={layout}
                onChange={e => setLayout(e.target.value)}
                className="page-select w-full"
              >
                {Object.entries(t.catalog.layouts).map(([k, v]) => (
                  <option key={k} value={k}>{v as string}</option>
                ))}
              </select>
            </div>

            {/* Checkboxes */}
            <div className="flex gap-4 flex-wrap">
              {[
                { key: 'prices', checked: includePrices, set: setIncludePrices, label: t.catalog.includePrices },
                { key: 'qr',     checked: includeQR,     set: setIncludeQR,     label: t.catalog.includeQR     },
                { key: 'index',  checked: includeIndex,  set: setIncludeIndex,  label: t.catalog.includeIndex  },
              ].map(({ key, checked, set, label }) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={e => set(e.target.checked)}
                    className="accent-craft-500"
                  />
                  <span className="text-xs text-stone-300">{label}</span>
                </label>
              ))}
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              <Button
                variant="primary"
                className="flex-1"
                loading={generating}
                onClick={handleGeneratePDF}
                icon={<BookOpen className="w-4 h-4" />}
              >
                {t.catalog.generatePDF}
              </Button>
              <Button
                variant="secondary"
                onClick={handleSaveCatalog}
                title={lang === 'it' ? 'Salva configurazione' : 'Save configuration'}
              >
                💾
              </Button>
            </div>
          </div>

          {/* Saved catalogs */}
          {savedCatalogs.length > 0 && (
            <div className="border-t border-stone-700 pt-4">
              <p className="text-xs text-stone-500 uppercase tracking-wider mb-2">
                {t.catalog.savedCatalogs}
              </p>
              <div className="space-y-1.5 max-h-40 overflow-y-auto custom-scrollbar">
                {savedCatalogs.map(cat => (
                  <div
                    key={cat.id}
                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-stone-800 transition-colors group"
                  >
                    <div
                      className="w-3 h-3 rounded-sm flex-shrink-0"
                      style={{ backgroundColor: cat.cover_color || COVER_COLORS[0] }}
                    />
                    <button
                      onClick={() => cat.id != null && handleLoadCatalog(cat.id)}
                      className="flex-1 text-left text-xs text-stone-300 hover:text-stone-100 truncate"
                    >
                      {cat.title}
                    </button>
                    <button
                      onClick={async () => {
                        if (cat.id == null) return
                        await window.craftbook.catalogs.delete(cat.id)
                        setSavedCatalogs(prev => prev.filter(c => c.id !== cat.id))
                      }}
                      className="opacity-0 group-hover:opacity-100 text-stone-600 hover:text-red-400 transition-all"
                      aria-label={lang === 'it' ? 'Elimina catalogo' : 'Delete catalog'}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right panel — preview — fully scrollable ────────────────── */}
        <div className="flex-1 min-w-0">
          <div
            className="rounded-2xl p-4"
            style={{
              background: 'var(--bg-secondary)',
              border:     '1px solid var(--border-subtle)',
            }}
          >
            {/* Preview header — sticky inside the panel */}
            <div
              className="flex items-center justify-between mb-4 pb-3"
              style={{ borderBottom: '1px solid var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-stone-400" />
                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {t.catalog.preview}
                  {' — '}
                  <span style={{ color: 'var(--accent)' }}>
                    {selectedIds.size}
                  </span>
                  {' '}
                  {selectedIds.size === 1 ? loc.workSingular : loc.workPlural}
                  {' · '}
                  {estimatedPages()} {t.catalog.pdfPages}
                </span>
              </div>

              {/* Page breakdown badge */}
              {selectedIds.size > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full"
                    style={{
                      background: 'var(--bg-tertiary)',
                      color:      'var(--text-muted)',
                      border:     '1px solid var(--border-subtle)',
                    }}
                  >
                    1 {loc.coverPage}
                  </span>
                  {includeIndex && (
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-full"
                      style={{
                        background: 'var(--bg-tertiary)',
                        color:      'var(--text-muted)',
                        border:     '1px solid var(--border-subtle)',
                      }}
                    >
                      1 {loc.indexPage}
                    </span>
                  )}
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full"
                    style={{
                      background: 'color-mix(in srgb, var(--accent) 15%, transparent)',
                      color:      'var(--accent)',
                      border:     '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
                    }}
                  >
                    {Math.ceil(selectedIds.size / (layout === '2-per-page' ? 2 : layout === 'compact' ? 4 : 1))}{' '}
                    {loc.page}
                  </span>
                  <span
                    className="text-[10px] px-2 py-0.5 rounded-full"
                    style={{
                      background: 'var(--bg-tertiary)',
                      color:      'var(--text-muted)',
                      border:     '1px solid var(--border-subtle)',
                    }}
                  >
                    1 {loc.contactsPage}
                  </span>
                </div>
              )}
            </div>

            {/* Cover preview */}
            <div
              className="rounded-xl overflow-hidden mb-5 shadow-xl"
              style={{ backgroundColor: coverColor }}
            >
              <div className="p-6 min-h-[120px] flex flex-col justify-between">
                <div>
                  {settings?.profile?.name && (
                    <p className="text-sm opacity-70" style={{ color: '#fdf8f3' }}>
                      {settings.profile.name}
                      {settings.profile.specialization && ` · ${settings.profile.specialization}`}
                    </p>
                  )}
                  <h2
                    className="text-2xl font-serif font-bold mt-2 leading-tight"
                    style={{ color: '#fdf8f3' }}
                  >
                    {catalogTitle || loc.defaultTitle}
                  </h2>
                  <p className="text-sm opacity-60 mt-1" style={{ color: '#fdf8f3' }}>
                    {selectedIds.size}{' '}
                    {selectedIds.size === 1 ? loc.workSingular : loc.workPlural}
                  </p>
                </div>
              </div>
            </div>

            {/* Works sheets section */}
            <div>
              {/* Section header with show-all toggle */}
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-stone-500 uppercase tracking-wider">
                  {loc.workSheets}
                  {selectedWorks.length > 0 && (
                    <span className="ml-2 normal-case" style={{ color: 'var(--text-muted)' }}>
                      ({selectedWorks.length})
                    </span>
                  )}
                </p>

                {/* Expand / collapse toggle — only shown when > 6 works */}
                {hasMore && (
                  <button
                    onClick={() => {
                      setSheetsExpanded(prev => {
                        // When collapsing, scroll preview back to top
                        if (prev && previewScrollRef.current) {
                          previewScrollRef.current.scrollIntoView({
                            behavior: 'smooth',
                            block:    'start',
                          })
                        }
                        return !prev
                      })
                    }}
                    className="flex items-center gap-1 text-xs transition-colors"
                    style={{ color: 'var(--accent)' }}
                  >
                    {sheetsExpanded ? (
                      <>
                        <ChevronUp className="w-3 h-3" />
                        {loc.showLess}
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3 h-3" />
                        {loc.showAll} ({selectedWorks.length})
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Empty state */}
              {selectedIds.size === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <BookOpen className="w-10 h-10 text-stone-600 mb-3" />
                  <p className="text-stone-500 text-sm">{loc.selectHint}</p>
                </div>
              ) : (
                <>
                  {/*
                    SCROLLABLE GRID — uses a max-height when collapsed (shows ~3 rows of 2 = 6 items),
                    and auto height when expanded, so all items are visible.
                    The outer page already scrolls, so we don't add a nested scrollbar.
                  */}
                  <div
                    ref={previewScrollRef}
                    className={clsx(
                      `grid gap-3`,
                      gridCols === 3 ? 'grid-cols-3' : 'grid-cols-2'
                    )}
                    style={{
                      // Collapsed: show 3 rows max (each ~72px + 12px gap)
                      maxHeight:  sheetsExpanded ? 'none' : '260px',
                      overflow:   sheetsExpanded ? 'visible' : 'hidden',
                      // Smooth reveal
                      transition: 'max-height 0.3s ease',
                    }}
                  >
                    {worksToShow.map((work, index) => (
                      <PreviewWorkCard
                        key={work.id}
                        work={work}
                        includePrices={includePrices}
                        index={index}
                      />
                    ))}

                    {/* Contacts page placeholder — always last */}
                    {sheetsExpanded && (
                      <ContactsPagePreview
                        profile={settings?.profile}
                        coverColor={coverColor}
                        lang={lang}
                      />
                    )}
                  </div>

                  {/*
                    When collapsed and there are more than 6 items,
                    show a gradient fade + "show all" CTA at the bottom.
                  */}
                  {!sheetsExpanded && hasMore && (
                    <div className="relative mt-0">
                      {/* Gradient fade over the last row */}
                      <div
                        className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
                        style={{
                          background: `linear-gradient(to bottom, transparent 0%, var(--bg-secondary) 100%)`,
                        }}
                      />
                      {/* Show-all button */}
                      <button
                        onClick={() => setSheetsExpanded(true)}
                        className="relative z-10 w-full mt-2 flex items-center justify-center gap-2
                                   py-2.5 rounded-xl text-sm font-medium transition-all"
                        style={{
                          background:  'var(--bg-tertiary)',
                          border:      '1px solid var(--border-subtle)',
                          color:       'var(--accent)',
                        }}
                        onMouseEnter={e => {
                          (e.currentTarget as HTMLElement).style.background = 'color-mix(in srgb, var(--accent) 10%, var(--bg-tertiary))'
                        }}
                        onMouseLeave={e => {
                          (e.currentTarget as HTMLElement).style.background = 'var(--bg-tertiary)'
                        }}
                      >
                        <ChevronDown className="w-4 h-4" />
                        {loc.showAll} ({selectedWorks.length})
                        <span style={{ color: 'var(--text-muted)' }} className="text-xs">
                          · {loc.moreWorks(selectedWorks.length - 6)}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* When expanded — show "collapse" button at the bottom */}
                  {sheetsExpanded && selectedWorks.length > 6 && (
                    <button
                      onClick={() => {
                        setSheetsExpanded(false)
                        previewScrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                      }}
                      className="w-full mt-3 flex items-center justify-center gap-2
                                 py-2 rounded-xl text-xs font-medium transition-all"
                      style={{
                        background:  'var(--bg-tertiary)',
                        border:      '1px solid var(--border-subtle)',
                        color:       'var(--text-muted)',
                      }}
                      onMouseEnter={e => {
                        (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'
                      }}
                      onMouseLeave={e => {
                        (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'
                      }}
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                      {loc.showLess}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Live preview note */}
            <p
              className="text-xs mt-5 italic"
              style={{ color: 'var(--text-faint)' }}
            >
              {loc.livePreview}
            </p>
          </div>
        </div>

      </div>
    </div>
  )
}

// ─── PreviewWorkCard — extracted for clarity ──────────────────────────────────
interface PreviewWorkCardProps {
  work:          Work
  includePrices: boolean
  index:         number
}

const PreviewWorkCard: React.FC<PreviewWorkCardProps> = ({ work, includePrices, index }) => (
  <div
    className="rounded-xl p-3 flex gap-2 transition-all"
    style={{
      background:  'var(--bg-primary)',
      border:      '1px solid var(--border-subtle)',
      minHeight:   '72px',
    }}
  >
    {/* Thumbnail */}
    <div
      className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0"
      style={{ background: 'var(--bg-tertiary)' }}
    >
      {work.primary_image ? (
        <img
          src={`file://${work.primary_image}`}
          alt=""
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-base">🏺</div>
      )}
    </div>

    {/* Info */}
    <div className="flex-1 min-w-0">
      {/* Position badge */}
      <div className="flex items-center gap-1.5 mb-0.5">
        <span
          className="text-[9px] font-mono px-1 rounded"
          style={{
            background: 'var(--bg-tertiary)',
            color:      'var(--text-faint)',
          }}
        >
          {index + 1}
        </span>
        <p
          className="text-xs font-medium truncate"
          style={{ color: 'var(--text-primary)' }}
        >
          {work.title}
        </p>
      </div>

      {includePrices && work.price != null && (
        <p className="text-xs" style={{ color: 'var(--accent)' }}>
          {work.currency} {work.price.toLocaleString()}
        </p>
      )}

      {work.category && (
        <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
          {work.category}
        </p>
      )}
    </div>
  </div>
)

// ─── ContactsPagePreview ──────────────────────────────────────────────────────
interface ContactsPagePreviewProps {
  profile?:    ArtisanProfile
  coverColor:  string
  lang:        'it' | 'en'
}

const ContactsPagePreview: React.FC<ContactsPagePreviewProps> = ({
  profile,
  coverColor,
  lang,
}) => {
  const label = lang === 'it' ? 'Ultima pagina — Contatti' : 'Last page — Contacts'

  return (
    <div
      className="rounded-xl overflow-hidden col-span-full"
      style={{
        border:     '1px solid var(--border-subtle)',
        background: coverColor,
        minHeight:  '80px',
        opacity:    0.85,
      }}
    >
      <div className="px-4 py-3 flex items-center gap-4">
        {/* Mini logo */}
        {profile?.logo_path ? (
          <img
            src={`file://${profile.logo_path}`}
            alt="logo"
            className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
            style={{ border: '1px solid rgba(255,255,255,0.2)' }}
          />
        ) : (
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-base"
            style={{ background: 'rgba(255,255,255,0.15)' }}
          >
            🏺
          </div>
        )}

        {/* Contact info */}
        <div className="flex-1 min-w-0">
          <p
            className="text-[10px] uppercase tracking-wider mb-0.5"
            style={{ color: 'rgba(255,255,255,0.5)' }}
          >
            {label}
          </p>
          <p
            className="text-sm font-semibold truncate"
            style={{ color: 'rgba(255,255,255,0.95)' }}
          >
            {profile?.name || '—'}
          </p>
          <div className="flex gap-3 mt-0.5 flex-wrap">
            {profile?.email && (
              <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.6)' }}>
                {profile.email}
              </span>
            )}
            {profile?.phone && (
              <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.6)' }}>
                {profile.phone}
              </span>
            )}
            {profile?.website && (
              <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.6)' }}>
                {profile.website}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}