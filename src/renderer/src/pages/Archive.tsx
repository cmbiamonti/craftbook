import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Filter, Grid, List, Plus, Download, Upload } from 'lucide-react'
import { useAppStore }     from '../store/appStore'
import { WorkCard }        from '../components/works/WorkCard'
import { useT } from '../i18n/useT'
import { Work }            from '../types'
import { clsx }            from 'clsx'

export const Archive: React.FC = () => {
  const navigate = useNavigate()
  const {
    works, settings, loading,
    loadWorks, viewMode, setViewMode,
    filters, setFilters, allTags,
  } = useAppStore()
  const t    = useT()
  const lang = useAppStore(state => state.currentLang)

  const [searchInput,  setSearchInput]  = useState(filters.search || '')
  const [showFilters,  setShowFilters]  = useState(false)

  // Carica opere all'avvio
  useEffect(() => { loadWorks(filters) }, []) // eslint-disable-line

  // Debounce ricerca
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters({ search: searchInput })
      loadWorks({ ...filters, search: searchInput })
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput]) // eslint-disable-line

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...filters, [key]: value || undefined }
    setFilters(newFilters)
    loadWorks(newFilters)
  }

  const handleExportCSV = async () => {
    await window.craftbook.export.csv(works)
  }

  const handleImportCSV = async () => {
    const csv = await window.craftbook.import.selectCSV()
    if (!csv) return
    const lines   = csv.split('\n').filter(Boolean)
    const headers = lines[0].split(',').map(h => h.replace(/"/g, '').trim())
    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(',').map(v => v.replace(/^"|"$/g, '').trim())
      const work: any = {}
      headers.forEach((h, idx) => { work[h] = vals[idx] })
      if (work.title) await window.craftbook.works.create(work, [])
    }
    loadWorks(filters)
  }

  const sortOptions = [
    { value: 'created',  label: 'Data inserimento' },
    { value: 'title',    label: 'Titolo'           },
    { value: 'price',    label: 'Prezzo'           },
    { value: 'date',     label: 'Data creazione'   },
    { value: 'category', label: 'Categoria'        },
  ]

  // ── stili inline tema-aware ──────────────────────────────────────────────
  const inputStyle: React.CSSProperties = {
    width:           '100%',
    background:      'var(--bg-input)',
    border:          '1px solid var(--border-subtle)',
    borderRadius:    '0.75rem',
    padding:         '0.5rem 1rem 0.5rem 2.5rem',
    fontSize:        '0.875rem',
    color:           'var(--text-primary)',
    outline:         'none',
    transition:      'border-color .15s',
  }

  const selectStyle: React.CSSProperties = {
    width:        '100%',
    background:   'var(--bg-input)',
    border:       '1px solid var(--border-subtle)',
    borderRadius: '0.5rem',
    padding:      '0.375rem 0.5rem',
    fontSize:     '0.875rem',
    color:        'var(--text-primary)',
    outline:      'none',
    cursor:       'pointer',
  }

  const ghostBtnStyle: React.CSSProperties = {
    display:      'inline-flex',
    alignItems:   'center',
    gap:          '0.375rem',
    border:       '1px solid var(--border-subtle)',
    borderRadius: '0.75rem',
    padding:      '0.5rem 0.75rem',
    fontSize:     '0.875rem',
    color:        'var(--text-secondary)',
    background:   'transparent',
    cursor:       'pointer',
    transition:   'border-color .15s, color .15s',
  }

  return (
    <div
      className="min-h-full p-6 max-w-7xl mx-auto"
      style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <h1
          className="text-2xl font-serif font-semibold"
          style={{ color: 'var(--text-primary)' }}
        >
          {t.archive.title}
        </h1>

        <div className="flex gap-2">
          {/* Import CSV */}
          <button
            onClick={handleImportCSV}
            style={ghostBtnStyle}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'
              ;(e.currentTarget as HTMLElement).style.color      = 'var(--text-primary)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-subtle)'
              ;(e.currentTarget as HTMLElement).style.color      = 'var(--text-secondary)'
            }}
          >
            <Upload className="w-4 h-4" />
            {t.archive.importCSV}
          </button>

          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            style={ghostBtnStyle}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'
              ;(e.currentTarget as HTMLElement).style.color      = 'var(--text-primary)'
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-subtle)'
              ;(e.currentTarget as HTMLElement).style.color      = 'var(--text-secondary)'
            }}
          >
            <Download className="w-4 h-4" />
            {t.archive.exportCSV}
          </button>

          {/* New work */}
          <button
            onClick={() => navigate('/works/new')}
            className="flex items-center gap-1.5 bg-craft-600 hover:bg-craft-500
                       text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t.archive.newWork}
          </button>
        </div>
      </div>

      {/* ── Search + Controls ────────────────────────────────────────────── */}
      <div className="flex gap-3 mb-4">

        {/* Search input */}
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            placeholder={t.archive.search}
            style={inputStyle}
            onFocus={e => {
              e.currentTarget.style.borderColor = 'var(--accent)'
              e.currentTarget.style.boxShadow   = '0 0 0 3px color-mix(in srgb, var(--accent) 20%, transparent)'
            }}
            onBlur={e => {
              e.currentTarget.style.borderColor = 'var(--border-subtle)'
              e.currentTarget.style.boxShadow   = 'none'
            }}
          />
        </div>

        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm border transition-colors"
          style={{
            background:  showFilters ? 'var(--accent)'        : 'transparent',
            borderColor: showFilters ? 'var(--accent)'        : 'var(--border-subtle)',
            color:       showFilters ? '#ffffff'               : 'var(--text-secondary)',
          }}
        >
          <Filter className="w-4 h-4" />
          {t.archive.filters}
        </button>

        {/* Grid / List switcher */}
        <div
          className="flex gap-1 rounded-xl p-1"
          style={{
            background:  'var(--bg-secondary)',
            border:      '1px solid var(--border-subtle)',
          }}
        >
          {(['grid', 'list'] as const).map(mode => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className="p-1.5 rounded-lg transition-colors"
              style={{
                background: viewMode === mode ? 'var(--bg-tertiary)' : 'transparent',
                color:      viewMode === mode ? 'var(--text-primary)' : 'var(--text-muted)',
              }}
            >
              {mode === 'grid'
                ? <Grid className="w-4 h-4" />
                : <List className="w-4 h-4" />
              }
            </button>
          ))}
        </div>
      </div>

      {/* ── Filter panel ────────────────────────────────────────────────── */}
      {showFilters && (
        <div
          className="rounded-xl p-4 mb-4 grid grid-cols-4 gap-4"
          style={{
            background:  'var(--bg-secondary)',
            border:      '1px solid var(--border-subtle)',
          }}
        >
          {/* Categoria */}
          <div>
            <label
              className="text-xs uppercase tracking-wider block mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Categoria
            </label>
            <select
              value={filters.category || ''}
              onChange={e => handleFilterChange('category', e.target.value)}
              className="page-select w-full"
            >
              <option value="">Tutte</option>
              {t.categories.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {/* Disponibilità */}
          <div>
            <label
              className="text-xs uppercase tracking-wider block mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Disponibilità
            </label>
            <select
              value={filters.status || ''}
              onChange={e => handleFilterChange('status', e.target.value)}
              className="page-select w-full"
            >
              <option value="">Tutti</option>
              <option value="available">Disponibile</option>
              <option value="sold">Venduto</option>
            </select>
          </div>

          {/* Tag */}
          <div>
            <label
              className="text-xs uppercase tracking-wider block mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              Tag
            </label>
            <select
              value={filters.tag || ''}
              onChange={e => handleFilterChange('tag', e.target.value)}
              className="page-select w-full"
            >
              <option value="">Tutti</option>
              {allTags.map(({ tag }) => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>
          </div>

          {/* Ordina */}
          <div>
            <label
              className="text-xs uppercase tracking-wider block mb-1"
              style={{ color: 'var(--text-muted)' }}
            >
              {t.archive.sortBy}
            </label>
            <select
              value={filters.sortBy || 'created'}
              onChange={e => handleFilterChange('sortBy', e.target.value)}
              className="page-select w-full"
            >
              {sortOptions.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* ── Results count ───────────────────────────────────────────────── */}
      <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
        {works.length} {works.length === 1 ? 'opera' : 'opere'}
      </p>

      {/* ── Works ───────────────────────────────────────────────────────── */}
      {loading ? (
        <div className={clsx(
          viewMode === 'grid' ? 'grid grid-cols-4 gap-4' : 'space-y-2'
        )}>
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className={clsx('rounded-2xl animate-pulse', viewMode === 'grid' ? 'aspect-square' : 'h-16')}
              style={{ background: 'var(--bg-secondary)' }}
            />
          ))}
        </div>
      ) : works.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="text-5xl mb-4">🔍</div>
          <p style={{ color: 'var(--text-secondary)' }}>{t.archive.noResults}</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-4 gap-4">
          {works.map(work => <WorkCard key={work.id} work={work} />)}
        </div>
      ) : (
        <div className="space-y-2">
          {works.map(work => <WorkListRow key={work.id} work={work} />)}
        </div>
      )}
    </div>
  )
}

// ─── WorkListRow ──────────────────────────────────────────────────────────────
const WorkListRow: React.FC<{ work: Work }> = ({ work }) => {
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(false)

  return (
    <div
      onClick={() => navigate(`/works/${work.id}`)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="flex items-center gap-4 rounded-xl px-4 py-3 cursor-pointer transition-all"
      style={{
        background:  hovered ? 'var(--bg-secondary)' : 'var(--bg-card)',
        border:      `1px solid ${hovered ? 'var(--border-medium)' : 'var(--border-subtle)'}`,
        boxShadow:   hovered ? 'var(--shadow-sm)' : 'none',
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
            alt={work.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center text-lg"
            style={{ color: 'var(--text-faint)' }}
          >
            🏺
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span
            className="text-xs font-mono"
            style={{ color: 'var(--text-muted)' }}
          >
            {work.sku}
          </span>
          <h3
            className="font-medium text-sm truncate transition-colors"
            style={{ color: hovered ? 'var(--accent)' : 'var(--text-primary)' }}
          >
            {work.title}
          </h3>
        </div>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {work.category}{work.technique ? ` · ${work.technique}` : ''}
        </p>
      </div>

      {/* Price */}
      {work.price != null && (
        <p
          className="font-semibold text-sm flex-shrink-0"
          style={{ color: 'var(--accent)' }}
        >
          {work.currency} {work.price.toLocaleString('it-IT')}
        </p>
      )}

      {/* Date on hover */}
      {hovered && work.creation_date && (
        <div className="text-xs flex-shrink-0" style={{ color: 'var(--text-faint)' }}>
          {work.creation_date}
        </div>
      )}
    </div>
  )
}