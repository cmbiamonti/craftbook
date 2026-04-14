import React, { useState } from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Archive, Plus, BookOpen,
  Settings, ChevronLeft, ChevronRight,
  Presentation, Sun, Moon,
} from 'lucide-react'
import { useAppStore }     from '../../store/appStore'
import { useThemeStore }   from '../../store/themeStore'
import { useTranslations } from '../../i18n'
import { clsx }            from 'clsx'

interface LayoutProps { children: React.ReactNode }

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false)
  const { settings, presentationMode, setPresentationMode } = useAppStore()
  const { resolved, toggle } = useThemeStore()
  const lang = settings?.language || 'it'
  const t    = useTranslations(lang)

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: t.nav.dashboard },
    { to: '/archive',   icon: Archive,         label: t.nav.archive   },
    { to: '/works/new', icon: Plus,            label: t.nav.newWork   },
    { to: '/catalogs',  icon: BookOpen,        label: t.nav.catalogs  },
    { to: '/settings',  icon: Settings,        label: t.nav.settings  },
  ]

  // Labels localizzate per i controlli in fondo alla sidebar
  const themeLabel        = resolved === 'dark'
    ? (lang === 'it' ? 'Scuro'   : 'Dark')
    : (lang === 'it' ? 'Chiaro'  : 'Light')
  const themeToggleTitleD = lang === 'it' ? 'Passa al tema chiaro' : 'Switch to light theme'
  const themeToggleTitleL = lang === 'it' ? 'Passa al tema scuro'  : 'Switch to dark theme'
  const presentationLabel = lang === 'it' ? 'Presentazione'        : 'Presentation'
  const exitLabel         = lang === 'it' ? '✕ Esci dalla presentazione' : '✕ Exit presentation'

  /* ── Presentation mode ───────────────────────────────────────────────── */
  if (presentationMode) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col page-root">
        <div className="flex-1 overflow-auto">{children}</div>
        <button
          onClick={() => setPresentationMode(false)}
          className="absolute top-4 right-4 px-3 py-1.5 rounded-lg text-sm cb-panel"
          style={{ color: 'var(--text-secondary)' }}
        >
          {exitLabel}
        </button>
      </div>
    )
  }

  return (
    <div
      className="flex h-screen overflow-hidden theme-transition"
      style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >
      {/* ── Sidebar ────────────────────────────────────────────────────── */}
      <aside
        className={clsx(
          'cb-sidebar flex flex-col flex-shrink-0 transition-all duration-300',
          collapsed ? 'w-16' : 'w-56'
        )}
      >
        {/* Logo */}
        <div
          className={clsx(
            'flex items-center gap-3 px-4 py-5 cb-divider',
            collapsed && 'justify-center px-0'
          )}
        >
          <span className="text-2xl select-none">🏺</span>
          {!collapsed && (
            <div>
              <h1
                className="text-sm font-bold font-serif"
                style={{ color: 'var(--text-primary)' }}
              >
                CraftBook
              </h1>
              <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {lang === 'it' ? 'Archivio artigiano' : 'Artisan archive'}
              </p>
            </div>
          )}
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-2 py-4 space-y-1">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                clsx('cb-nav-item', collapsed && 'justify-center px-0', isActive && 'active')
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!collapsed && label}
            </NavLink>
          ))}
        </nav>

        {/* ── Bottom controls (expanded) ─────────────────────────────── */}
        {!collapsed && (
          <div className="px-3 pb-2 space-y-1">

            {/* Theme toggle row */}
            <div
              className="flex items-center justify-between px-3 py-2 rounded-xl"
              style={{ color: 'var(--text-muted)' }}
            >
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {themeLabel}
              </span>

              {/* Toggle switch */}
              <button
                onClick={toggle}
                title={resolved === 'dark' ? themeToggleTitleD : themeToggleTitleL}
                className={clsx(
                  'relative w-14 h-7 rounded-full border flex items-center px-1',
                  'transition-all duration-300 cursor-pointer focus:outline-none',
                  'focus:ring-2 focus:ring-offset-2',
                )}
                style={{
                  background:  resolved === 'dark' ? 'var(--bg-tertiary)' : '#fef3c7',
                  borderColor: resolved === 'dark' ? 'var(--border-medium)' : '#fbbf24',
                }}
              >
                {/* Moon icon — left */}
                <span
                  className="absolute left-1.5 transition-opacity duration-200"
                  style={{ opacity: resolved === 'dark' ? 1 : 0 }}
                >
                  <Moon className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                </span>

                {/* Sun icon — right */}
                <span
                  className="absolute right-1.5 transition-opacity duration-200"
                  style={{ opacity: resolved === 'light' ? 1 : 0 }}
                >
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                </span>

                {/* Thumb */}
                <span
                  className="relative z-10 w-5 h-5 rounded-full shadow-md transition-all duration-300"
                  style={{
                    background: resolved === 'dark' ? '#d6d3d1' : '#f59e0b',
                    transform:  resolved === 'dark' ? 'translateX(0)' : 'translateX(28px)',
                  }}
                />
              </button>
            </div>

            {/* Presentation mode button */}
            <button
              onClick={() => setPresentationMode(true)}
              className="cb-nav-item w-full text-xs"
            >
              <Presentation className="w-3.5 h-3.5 flex-shrink-0" />
              {presentationLabel}
            </button>

          </div>
        )}

        {/* ── Collapsed: only theme icon ─────────────────────────────── */}
        {collapsed && (
          <div className="px-2 pb-2 flex justify-center">
            <button
              onClick={toggle}
              className="p-2 rounded-xl cb-nav-item"
              title={resolved === 'dark' ? themeToggleTitleD : themeToggleTitleL}
            >
              {resolved === 'dark'
                ? <Sun  className="w-4 h-4" />
                : <Moon className="w-4 h-4" />
              }
            </button>
          </div>
        )}

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center py-3 cb-divider transition-colors"
          style={{ color: 'var(--text-faint)' }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-faint)')}
          title={collapsed
            ? (lang === 'it' ? 'Espandi sidebar' : 'Expand sidebar')
            : (lang === 'it' ? 'Comprimi sidebar' : 'Collapse sidebar')
          }
        >
          {collapsed
            ? <ChevronRight className="w-4 h-4" />
            : <ChevronLeft  className="w-4 h-4" />
          }
        </button>
      </aside>

      {/* ── Main content ───────────────────────────────────────────────── */}
      <main
        className="flex-1 overflow-y-auto"
        style={{ background: 'var(--bg-primary)' }}
      >
        {children}
      </main>
    </div>
  )
}