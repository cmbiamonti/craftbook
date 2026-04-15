import React, { useEffect } from 'react'
import { useNavigate }       from 'react-router-dom'
import { Plus, TrendingUp, Package, ShoppingBag, BookOpen } from 'lucide-react'
import { useAppStore }               from '../store/appStore'
import { WorkCard, AddWorkCard }      from '../components/works/WorkCard'
import { useT }                      from '../i18n/useT'

export const Dashboard: React.FC = () => {
  const navigate = useNavigate()
  const t        = useT()
  const lang     = useAppStore(state => state.currentLang)

  // ── Store ──────────────────────────────────────────────────────────────────
  const {
    works,
    stats,
    settings,      // ← FIX: era mancante
    loading,
    loadWorks,
    loadStats,
    setFilters,
  } = useAppStore()

  // ── Bootstrap ──────────────────────────────────────────────────────────────
  useEffect(() => {
    loadWorks({ sortBy: 'created', sortDir: 'desc' })
    loadStats()
  }, [])

  // ── Derived ────────────────────────────────────────────────────────────────
  const recentWorks = works.slice(0, 8)
  const currentYear = new Date().getFullYear()

  const statCards = [
    {
      label: t.dashboard.works,
      value: stats?.total     || 0,
      icon:  Package,
      color: 'var(--text-primary)',
    },
    {
      label: t.dashboard.available,
      value: stats?.available || 0,
      icon:  TrendingUp,
      color: '#10b981',
    },
    {
      label: t.dashboard.sold,
      value: stats?.sold      || 0,
      icon:  ShoppingBag,
      color: 'var(--accent)',
    },
    {
      label: t.dashboard.catalogs,
      value: stats?.catalogs  || 0,
      icon:  BookOpen,
      color: '#60a5fa',
    },
  ]

  // ── Footer hint — localised ────────────────────────────────────────────────
  const footerHint = lang === 'it'
    ? 'Filtri rapidi per categoria · Click sulla card → scheda completa'
    : 'Quick category filters · Click a card → full sheet'

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="page-root p-6 max-w-6xl mx-auto">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1
            className="text-2xl font-serif font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {t.dashboard.title}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {settings?.profile?.name || (lang === 'it' ? 'Artigiano' : 'Artisan')}
            {' · '}
            {currentYear}
          </p>
        </div>

        <button
          onClick={() => navigate('/works/new')}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm
                     font-medium text-white transition-colors shadow-lg"
          style={{ background: 'var(--accent)' }}
          onMouseEnter={e =>
            (e.currentTarget.style.background = 'var(--accent-hover)')
          }
          onMouseLeave={e =>
            (e.currentTarget.style.background = 'var(--accent)')
          }
        >
          <Plus className="w-4 h-4" />
          {t.form.newWork}
        </button>
      </div>

      {/* ── Stat cards ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-4 gap-3 mb-8">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="cb-stat">
            <Icon className="w-4 h-4 mb-2" style={{ color }} />
            <p className="text-3xl font-bold" style={{ color }}>
              {value}
            </p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              {label}
            </p>
          </div>
        ))}
      </div>

      {/* ── Category quick filters ─────────────────────────────────────────── */}
      {stats?.categories && stats.categories.length > 0 && (
        <div className="flex gap-2 mb-6 flex-wrap">

          {/* "All" button */}
          <button
            onClick={() => {
              setFilters({ category: undefined })
              loadWorks({ sortBy: 'created', sortDir: 'desc' })
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            {t.dashboard.allCategories}
          </button>

          {/* Per-category buttons */}
          {stats.categories.map(cat => (
            <button
              key={cat.category}
              onClick={() => {
                setFilters({ category: cat.category })
                loadWorks({ category: cat.category, sortBy: 'created', sortDir: 'desc' })
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
              style={{
                background: 'var(--bg-card)',
                border:     '1px solid var(--border-subtle)',
                color:      'var(--text-secondary)',
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-medium)'
                ;(e.currentTarget as HTMLElement).style.color      = 'var(--text-primary)'
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-subtle)'
                ;(e.currentTarget as HTMLElement).style.color      = 'var(--text-secondary)'
              }}
            >
              {cat.category}
              <span className="ml-1.5" style={{ color: 'var(--text-muted)' }}>
                {cat.count}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* ── Works grid ─────────────────────────────────────────────────────── */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider mb-4 cb-label">
          {t.dashboard.recentWorks}
        </h2>

        {/* Loading skeleton */}
        {loading ? (
          <div className="grid grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className="aspect-square rounded-2xl animate-pulse"
                style={{ background: 'var(--bg-tertiary)' }}
              />
            ))}
          </div>

        /* Empty state */
        ) : works.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-6xl mb-4">🏺</div>
            <p className="mb-4" style={{ color: 'var(--text-secondary)' }}>
              {t.dashboard.addFirst}
            </p>
            <button
              onClick={() => navigate('/works/new')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl
                         text-sm font-medium text-white"
              style={{ background: 'var(--accent)' }}
            >
              <Plus className="w-4 h-4" />
              {t.form.newWork}
            </button>
          </div>

        /* Grid */
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {recentWorks.map(work => (
              <WorkCard key={work.id} work={work} />
            ))}
            <AddWorkCard />
          </div>
        )}
      </div>

      {/* ── Footer hint ────────────────────────────────────────────────────── */}
      {works.length > 0 && (
        <p
          className="text-xs mt-6 text-center"
          style={{ color: 'var(--text-faint)' }}
        >
          {footerHint}
        </p>
      )}
    </div>
  )
}