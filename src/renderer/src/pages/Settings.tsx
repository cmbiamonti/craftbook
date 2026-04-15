import React, { useEffect, useState } from 'react'
import {
  User, Printer, Tag, Database, Palette,
  Info, Upload, Save, Sun, Moon, Monitor,
} from 'lucide-react'
import { useAppStore }     from '../store/appStore'
import { useThemeStore }   from '../store/themeStore'
import { useT } from '../i18n/useT'
import { ArtisanProfile }  from '../types'
import { Input, Textarea } from '../components/shared/Input'
import { Button }          from '../components/shared/Button'
import { clsx }            from 'clsx'
import toast               from 'react-hot-toast'
import type { ThemeMode }  from '../store/themeStore'

type SettingsSection = 'profile' | 'print' | 'categories' | 'backup' | 'appearance' | 'info'

// ─── ThemePills ───────────────────────────────────────────────────────────────
const ThemePills: React.FC<{
  current:  ThemeMode
  onChange: (m: ThemeMode) => void
  lang:     'it' | 'en'
}> = ({ current, onChange, lang }) => {
  const options: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    {
      value: 'light',
      label: lang === 'it' ? 'Chiaro'  : 'Light',
      icon:  <Sun     className="w-5 h-5" />,
    },
    {
      value: 'dark',
      label: lang === 'it' ? 'Scuro'   : 'Dark',
      icon:  <Moon    className="w-5 h-5" />,
    },
    {
      value: 'system',
      label: lang === 'it' ? 'Sistema' : 'System',
      icon:  <Monitor className="w-5 h-5" />,
    },
  ]

  return (
    <div className="grid grid-cols-3 gap-3">
      {options.map(opt => (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={clsx('cb-theme-pill', current === opt.value && 'active')}
        >
          {opt.icon}
          <span>{opt.label}</span>
          <span className="cb-theme-pill-badge">
            {lang === 'it' ? 'attivo' : 'active'}
          </span>
        </button>
      ))}
    </div>
  )
}

// ─── ThemePreview ─────────────────────────────────────────────────────────────
const ThemePreview: React.FC<{ lang: 'it' | 'en' }> = ({ lang }) => (
  <div className="cb-panel mt-4">
    <p className="cb-label mb-3">
      {lang === 'it' ? 'Anteprima tema' : 'Theme preview'}
    </p>
    <div className="flex gap-3 items-start">
      {/* Mini card */}
      <div className="cb-card flex-1 p-3">
        <div className="w-full h-10 rounded-lg mb-2" style={{ background: 'var(--bg-tertiary)' }} />
        <div className="h-2 rounded mb-1.5 w-3/4" style={{ background: 'var(--text-muted)', opacity: 0.45 }} />
        <div className="h-2 rounded mb-2 w-1/2"   style={{ background: 'var(--text-faint)', opacity: 0.35 }} />
        <div className="h-2 rounded w-1/3"         style={{ background: 'var(--accent)',    opacity: 0.8  }} />
      </div>
      {/* Swatches */}
      <div className="flex flex-col gap-2 flex-shrink-0">
        {[
          { token: 'var(--bg-primary)',  label: lang === 'it' ? 'Sfondo' : 'BG'    },
          { token: 'var(--bg-card)',     label: 'Card'                               },
          { token: 'var(--text-primary)',label: lang === 'it' ? 'Testo'  : 'Text'   },
          { token: 'var(--accent)',      label: 'Accent'                             },
        ].map(({ token, label }) => (
          <div key={label} className="flex items-center gap-2">
            <div
              className="w-4 h-4 rounded flex-shrink-0"
              style={{ background: token, border: '1px solid var(--border-subtle)' }}
            />
            <span className="cb-label" style={{ letterSpacing: '0.04em' }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  </div>
)

// ─── Settings page ────────────────────────────────────────────────────────────
export const Settings: React.FC = () => {
  const { settings, loadSettings, saveSettings, setCurrentLang } = useAppStore()
  const { mode: themeMode, resolved, setMode: setThemeMode } = useThemeStore()
  const t    = useT()
  const lang = useAppStore(state => state.currentLang)

  const [activeSection, setActiveSection] = useState<SettingsSection>('profile')
  const [profile, setProfile] = useState<ArtisanProfile>({
    name: '', studio: '', specialization: '', website: '',
    email: '', phone: '', address: '', signature_text: '', logo_path: '',
  })
  const [saving,     setSaving]     = useState(false)
  const [lastBackup, setLastBackup] = useState<string | null>(null)
  const [language,   setLanguage]   = useState<'it' | 'en'>(lang)

  // Localised strings not in the shared i18n dict
  const loc = {
    noBackup:       lang === 'it' ? 'Nessun backup effettuato'   : 'No backup performed yet',
    restoreDesc:    lang === 'it'
      ? 'Ripristina un backup precedente del database.'
      : 'Restore a previous database backup.',
    themeHint:      lang === 'it'
      ? 'Scegli il tema dell\'interfaccia. La modifica è immediata.'
      : 'Choose the interface theme. The change is immediate.',
    langHint:       lang === 'it'
      ? 'Lingua dell\'interfaccia e delle etichette.'
      : 'Interface and label language.',
    activeTheme:    lang === 'it' ? 'Tema attivo:'              : 'Active theme:',
    detectedSys:    lang === 'it' ? '(rilevato dal sistema)'   : '(detected from system)',
    themeActive: {
      dark:  lang === 'it' ? 'Scuro'  : 'Dark',
      light: lang === 'it' ? 'Chiaro' : 'Light',
    },
    categoriesNote: lang === 'it'
      ? 'Le categorie vengono gestite automaticamente dall\'archivio.'
      : 'Categories are managed automatically from the archive.',
    themeToast: {
      light:  lang === 'it' ? '☀️ Tema chiaro'  : '☀️ Light theme',
      dark:   lang === 'it' ? '🌙 Tema scuro'   : '🌙 Dark theme',
      system: lang === 'it' ? '💻 Tema sistema' : '💻 System theme',
    },
    printDefaulted: (name: string) => lang === 'it'
      ? `Template "${name}" impostato come predefinito`
      : `Template "${name}" set as default`,
    printDefault:   lang === 'it' ? '✓ Predefinito'   : '✓ Default',
    printHintTitle: lang === 'it' ? '💡 Suggerimento' : '💡 Tip',
    printHint:      lang === 'it'
      ? 'Puoi sempre scegliere il template al momento della stampa dalla scheda opera — il template predefinito viene preselezionato.'
      : 'You can always choose the template when printing from the work card — the default template is pre-selected.',
    stackLabel:     lang === 'it' ? 'Stack'    : 'Stack',
    langLabel:      lang === 'it' ? 'Lingue'   : 'Languages',
    themeLabel:     lang === 'it' ? 'Tema'     : 'Theme',
    versionLabel:   lang === 'it' ? 'Versione' : 'Version',
    dbLabel:        'Database',
    appSubtitle:    lang === 'it'
      ? 'Strumento personale per artigiani'
      : 'Personal tool for craftspeople',
    printTpl: {
      classico: {
        title: lang === 'it' ? 'Classico' : 'Classic',
        desc:  lang === 'it'
          ? 'Header scuro, immagine sinistra, dati destra. Layout formale.'
          : 'Dark header, image left, data right. Formal layout.',
      },
      moderno: {
        title: lang === 'it' ? 'Moderno'   : 'Modern',
        desc:  lang === 'it'
          ? 'Hero image, drop-cap, tag pill. Layout contemporaneo.'
          : 'Hero image, drop-cap, tag pill. Contemporary layout.',
      },
      compatto: {
        title: lang === 'it' ? 'Compatto'  : 'Compact',
        desc:  lang === 'it'
          ? 'Griglia densa 2 colonne. Ideale per fiere.'
          : 'Dense 2-column grid. Ideal for fairs.',
      },
    },
  }

  // Sync local state when settings arrive
  useEffect(() => {
    if (!settings) return
    setProfile(settings.profile || {
      name: '', studio: '', specialization: '', website: '',
      email: '', phone: '', address: '', signature_text: '', logo_path: '',
    })
    setLanguage(settings.language || 'it')
    setLastBackup(settings.last_backup || null)
  }, [settings])

  // ── Handlers ───────────────────────────────────────────────────────────
  const handleSaveProfile = async () => {
    if (!settings) return
    setSaving(true)
    try {
      await saveSettings({ ...settings, profile, language })
      toast.success(t.settings.profile.save)
    } catch {
      toast.error(lang === 'it' ? 'Errore nel salvataggio' : 'Save error')
    } finally {
      setSaving(false)
    }
  }

  const handleUploadLogo = async () => {
    const path = await window.craftbook.settings.uploadLogo()
    if (path) {
      setProfile(prev => ({ ...prev, logo_path: path }))
      toast.success(lang === 'it' ? 'Logo caricato' : 'Logo uploaded')
    }
  }

  const handleBackup = async () => {
    const path = await window.craftbook.backup.create()
    if (path) {
      const now = new Date().toLocaleString(lang === 'it' ? 'it-IT' : 'en-GB')
      setLastBackup(now)
      if (settings) await saveSettings({ ...settings, last_backup: now })
      toast.success(lang === 'it' ? 'Backup salvato' : 'Backup saved')
    }
  }

  const handleRestore = async () => {
    const ok = await window.craftbook.backup.restore()
    if (ok) {
      toast.success(
        lang === 'it'
          ? "Backup ripristinato — riavvia l'app"
          : "Backup restored — restart the app"
      )
    }
  }

  const handleThemeChange = async (newMode: ThemeMode) => {
    setThemeMode(newMode)
    try { await window.craftbook.theme.set(newMode) } catch {}
    if (settings) await saveSettings({ ...settings, theme: newMode }).catch(console.error)
    toast.success(loc.themeToast[newMode])
  }

  const handleLanguageChange = async (newLang: 'it' | 'en') => {
    setLanguage(newLang)  // state locale del componente

    // 1. Aggiorna currentLang nello store → triggera re-render globale
    setCurrentLang(newLang)

    // 2. Persiste nel DB
    if (settings) {
      await saveSettings({ ...settings, language: newLang })
    }

    // Toast nella nuova lingua (già applicata grazie a setCurrentLang)
    toast.success(newLang === 'it' ? 'Lingua: Italiano' : 'Language: English')
  }

  // ── Nav items ──────────────────────────────────────────────────────────
  const navItems: { key: SettingsSection; label: string; icon: React.ReactNode }[] = [
    { key: 'profile',    label: t.settings.nav.profile,       icon: <User     className="w-4 h-4" /> },
    { key: 'print',      label: t.settings.nav.printTemplate, icon: <Printer  className="w-4 h-4" /> },
    { key: 'categories', label: t.settings.nav.categories,    icon: <Tag      className="w-4 h-4" /> },
    { key: 'backup',     label: t.settings.nav.backup,        icon: <Database className="w-4 h-4" /> },
    { key: 'appearance', label: t.settings.nav.appearance,    icon: <Palette  className="w-4 h-4" /> },
    { key: 'info',       label: t.settings.nav.info,          icon: <Info     className="w-4 h-4" /> },
  ]

  const cardStyle: React.CSSProperties = {
    background:   'var(--bg-tertiary)',
    border:       '1px solid var(--border-subtle)',
    borderRadius: '0.75rem',
    padding:      '1rem',
  }
  const panelStyle: React.CSSProperties = {
    background:   'var(--bg-secondary)',
    border:       '1px solid var(--border-subtle)',
    borderRadius: '1rem',
    padding:      '1.5rem',
    flex:         1,
  }

  // ── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="p-6 max-w-5xl mx-auto">

      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-serif font-semibold" style={{ color: 'var(--text-primary)' }}>
          {t.settings.title}
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          {t.settings.subtitle}
        </p>
      </div>

      <div className="flex gap-6">

        {/* ── Sidebar ────────────────────────────────────────────────────── */}
        <div className="w-56 flex-shrink-0 space-y-1">
          {navItems.map(item => {
            const isActive = activeSection === item.key
            return (
              <button
                key={item.key}
                onClick={() => setActiveSection(item.key)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left"
                style={{
                  background: isActive ? 'var(--accent-subtle)' : 'transparent',
                  color:      isActive ? 'var(--accent)'        : 'var(--text-secondary)',
                  border:     isActive
                    ? '1px solid color-mix(in srgb, var(--accent) 30%, transparent)'
                    : '1px solid transparent',
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.background = 'var(--bg-tertiary)'
                    ;(e.currentTarget as HTMLElement).style.color     = 'var(--text-primary)'
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    (e.currentTarget as HTMLElement).style.background = 'transparent'
                    ;(e.currentTarget as HTMLElement).style.color     = 'var(--text-secondary)'
                  }
                }}
              >
                <span style={{ color: isActive ? 'var(--accent)' : 'var(--text-muted)' }}>
                  {item.icon}
                </span>
                {item.label}
              </button>
            )
          })}

          {/* Last backup widget */}
          {lastBackup && (
            <div
              className="mt-4 rounded-xl p-3"
              style={{ background: 'var(--bg-tertiary)', border: '1px solid var(--border-subtle)' }}
            >
              <p className="text-xs uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                {t.settings.backup.lastBackup}
              </p>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{lastBackup}</p>
              <button
                onClick={handleBackup}
                className="mt-2 text-xs flex items-center gap-1 transition-colors"
                style={{ color: 'var(--accent)' }}
              >
                <Database className="w-3 h-3" />
                {t.settings.backup.backupNow}
              </button>
            </div>
          )}
        </div>

        {/* ── Content panel ──────────────────────────────────────────────── */}
        <div style={panelStyle}>

          {/* PROFILE */}
          {activeSection === 'profile' && (
            <div>
              <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--text-primary)' }}>
                {t.settings.profile.title}
              </h2>

              {/* Logo + name card */}
              <div style={cardStyle} className="mb-6">
                <div className="flex gap-4">
                  <div className="flex-shrink-0">
                    <div
                      className="w-20 h-20 rounded-xl overflow-hidden flex items-center justify-center cursor-pointer"
                      style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-medium)' }}
                      onClick={handleUploadLogo}
                    >
                      {profile.logo_path ? (
                        <img src={`file://${profile.logo_path}`} alt="Logo" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                          <Upload className="w-6 h-6" />
                          <span className="text-[10px]">Logo</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={handleUploadLogo}
                      className="text-xs mt-1 block text-center"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {t.settings.profile.uploadLogo}
                    </button>
                  </div>

                  <div className="flex-1 grid gap-3">
                    <Input
                      label={t.settings.profile.nameStudio}
                      value={profile.name || ''}
                      onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
                      placeholder="Marco Ferretti Ceramiche"
                    />
                    <Input
                      label={t.settings.profile.specialization}
                      value={profile.specialization || ''}
                      onChange={e => setProfile(p => ({ ...p, specialization: e.target.value }))}
                      placeholder={lang === 'it' ? 'Ceramica artigianale, Toscana' : 'Artisan ceramics, Tuscany'}
                    />
                    <Input
                      label={t.settings.profile.website}
                      value={profile.website || ''}
                      onChange={e => setProfile(p => ({ ...p, website: e.target.value }))}
                      placeholder="@marcoferretti.clay"
                    />
                  </div>
                </div>
              </div>

              {/* Contacts */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Input
                  label={t.settings.profile.email}
                  type="email"
                  value={profile.email || ''}
                  onChange={e => setProfile(p => ({ ...p, email: e.target.value }))}
                  placeholder="marco@ferretti.it"
                />
                <Input
                  label={t.settings.profile.phone}
                  value={profile.phone || ''}
                  onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))}
                  placeholder="+39 055 123 456"
                />
                <Input
                  label={t.settings.profile.address}
                  value={profile.address || ''}
                  onChange={e => setProfile(p => ({ ...p, address: e.target.value }))}
                  placeholder={lang === 'it' ? 'Via Roma 1, 50021 Impruneta (FI)' : '1 Main St, City'}
                />
                <Input
                  label={t.settings.profile.vat}
                  value={profile.vat || ''}
                  onChange={e => setProfile(p => ({ ...p, vat: e.target.value }))}
                />
              </div>

              <Textarea
                label={t.settings.profile.signatureText}
                value={profile.signature_text || ''}
                onChange={e => setProfile(p => ({ ...p, signature_text: e.target.value }))}
                placeholder={
                  lang === 'it'
                    ? 'Ogni pezzo è realizzato interamente a mano nel mio laboratorio di Impruneta, Firenze.'
                    : 'Each piece is entirely handmade in my studio in Impruneta, Florence.'
                }
                rows={3}
              />

              <div className="flex gap-3 mt-6">
                <Button
                  variant="primary"
                  loading={saving}
                  onClick={handleSaveProfile}
                  icon={<Save className="w-4 h-4" />}
                >
                  {t.settings.profile.save}
                </Button>
                <Button variant="ghost" onClick={() => loadSettings()}>
                  {t.settings.profile.cancel}
                </Button>
              </div>
            </div>
          )}

          {/* PRINT TEMPLATE */}
          {activeSection === 'print' && (
            <div>
              <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                {t.settings.nav.printTemplate}
              </h2>
              <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                {lang === 'it'
                  ? 'Scegli il template predefinito per la stampa delle schede.'
                  : 'Choose the default template for printing work cards.'}
              </p>

              <div className="grid grid-cols-3 gap-4 mb-6">
                {(['classico', 'moderno', 'compatto'] as const).map(tpl => {
                  const info = loc.printTpl[tpl]
                  const icons = { classico: '📄', moderno: '🎨', compatto: '📋' }
                  const isDefault = (settings as any)?.print_template === tpl

                  return (
                    <button
                      key={tpl}
                      onClick={async () => {
                        if (settings) {
                          await saveSettings({ ...settings, print_template: tpl } as any)
                          toast.success(loc.printDefaulted(info.title))
                        }
                      }}
                      className="p-4 rounded-xl border-2 text-left transition-all"
                      style={{
                        borderColor: isDefault ? 'var(--accent)'      : 'var(--border-subtle)',
                        background:  isDefault ? 'rgba(201,125,58,.08)' : 'var(--bg-tertiary)',
                      }}
                    >
                      <div className="text-2xl mb-2">{icons[tpl]}</div>
                      <p className="text-sm font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
                        {info.title}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {info.desc}
                      </p>
                      {isDefault && (
                        <p className="text-xs mt-2 font-medium" style={{ color: 'var(--accent)' }}>
                          {loc.printDefault}
                        </p>
                      )}
                    </button>
                  )
                })}
              </div>

              <div className="rounded-xl p-4 border"
                   style={{ background: 'var(--bg-tertiary)', borderColor: 'var(--border-subtle)' }}>
                <p className="text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {loc.printHintTitle}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {loc.printHint}
                </p>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {activeSection === 'categories' && (
            <div>
              <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                {t.settings.nav.categories}
              </h2>
              <div style={cardStyle}>
                <h3 className="text-sm font-medium mb-3" style={{ color: 'var(--text-primary)' }}>
                  {lang === 'it' ? 'Categorie predefinite' : 'Default categories'}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {t.categories.map(cat => (
                    <span
                      key={cat}
                      className="px-3 py-1.5 text-xs rounded-lg"
                      style={{
                        background: 'var(--bg-primary)',
                        border:     '1px solid var(--border-subtle)',
                        color:      'var(--text-secondary)',
                      }}
                    >
                      {cat}
                    </span>
                  ))}
                </div>
                <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>
                  {loc.categoriesNote}
                </p>
              </div>
            </div>
          )}

          {/* BACKUP */}
          {activeSection === 'backup' && (
            <div>
              <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                {t.settings.backup.title}
              </h2>
              <div className="space-y-4">
                <div style={cardStyle}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                        {t.settings.backup.lastBackup}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {lastBackup || loc.noBackup}
                      </p>
                    </div>
                    <Button variant="primary" onClick={handleBackup} icon={<Database className="w-4 h-4" />}>
                      {t.settings.backup.backupNow}
                    </Button>
                  </div>
                </div>

                <div style={cardStyle}>
                  <h3 className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                    {t.settings.backup.restore}
                  </h3>
                  <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                    {loc.restoreDesc}
                  </p>
                  <Button variant="secondary" onClick={handleRestore}>
                    {t.settings.backup.restore}
                  </Button>
                </div>

                <div
                  className="rounded-xl p-4"
                  style={{
                    background: 'color-mix(in srgb, #ef4444 6%, var(--bg-tertiary))',
                    border:     '1px solid color-mix(in srgb, #ef4444 25%, transparent)',
                  }}
                >
                  <h3 className="text-sm font-medium text-red-400 mb-1">
                    {t.settings.backup.resetData}
                  </h3>
                  <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                    {t.settings.backup.resetWarning}
                  </p>
                  <Button variant="danger" size="sm">
                    {t.settings.backup.resetData}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* APPEARANCE */}
          {activeSection === 'appearance' && (
            <div>
              <h2 className="text-lg font-semibold mb-6" style={{ color: 'var(--text-primary)' }}>
                {t.settings.appearance.title}
              </h2>

              <div className="space-y-8">

                {/* Theme selector */}
                <div>
                  <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                    {t.settings.appearance.theme}
                  </p>
                  <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
                    {loc.themeHint}
                  </p>

                  <ThemePills
                    current={themeMode}
                    onChange={handleThemeChange}
                    lang={lang}
                  />

                  {/* Live preview */}
                  <ThemePreview lang={lang} />

                  {/* Active theme info badge */}
                  <div
                    className="mt-3 flex items-center gap-2 px-3 py-2 rounded-xl text-xs"
                    style={{
                      background: 'var(--accent-subtle)',
                      border:     '1px solid color-mix(in srgb, var(--accent) 20%, transparent)',
                      color:      'var(--accent-text)',
                    }}
                  >
                    {resolved === 'dark'
                      ? <Moon className="w-3.5 h-3.5 flex-shrink-0" />
                      : <Sun  className="w-3.5 h-3.5 flex-shrink-0" />
                    }
                    <span>
                      {loc.activeTheme}{' '}
                      <strong>
                        {resolved === 'dark' ? loc.themeActive.dark : loc.themeActive.light}
                      </strong>
                      {themeMode === 'system' && ` ${loc.detectedSys}`}
                    </span>
                  </div>
                </div>

                {/* Divider */}
                <div style={{ borderTop: '1px solid var(--border-subtle)' }} />

                {/* Language selector */}
                <div>
                  <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                    {t.settings.appearance.language}
                  </p>
                  <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
                    {loc.langHint}
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    {(['it', 'en'] as const).map(l => (
                      <button
                        key={l}
                        onClick={() => handleLanguageChange(l)}
                        className="flex items-center justify-center gap-2 p-3 rounded-xl border-2 transition-all text-sm font-medium"
                        style={{
                          borderColor: language === l ? 'var(--accent)'       : 'var(--border-subtle)',
                          background:  language === l ? 'var(--accent-subtle)' : 'transparent',
                          color:       language === l ? 'var(--accent-text)'   : 'var(--text-secondary)',
                        }}
                      >
                        <span>{l === 'it' ? '🇮🇹' : '🇬🇧'}</span>
                        <span>{l === 'it' ? 'Italiano' : 'English'}</span>
                        {language === l && (
                          <span className="ml-auto text-xs opacity-70">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* INFO */}
          {activeSection === 'info' && (
            <div>
              <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                {t.settings.nav.info}
              </h2>
              <div className="space-y-4">

                {/* App card */}
                <div className="rounded-xl p-6 text-center" style={cardStyle}>
                  <div className="text-5xl mb-3">🏺</div>
                  <h3
                    className="text-xl font-serif font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    CraftBook
                  </h3>
                  <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
                    {loc.appSubtitle}
                  </p>
                  <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                    {loc.versionLabel} 1.0.0
                  </p>
                </div>

                {/* Tech stack */}
                <div style={cardStyle} className="space-y-3">
                  {[
                    [loc.dbLabel,    'SQLite (locale / local)'],
                    [loc.stackLabel, 'Electron + React + TypeScript'],
                    [loc.langLabel,  '🇮🇹 Italiano / 🇬🇧 English'],
                    [loc.themeLabel, resolved === 'dark' ? '🌙 ' + loc.themeActive.dark : '☀️ ' + loc.themeActive.light],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between items-center text-sm">
                      <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                      <span
                        className="font-mono text-xs px-2 py-0.5 rounded"
                        style={{
                          background: 'var(--bg-primary)',
                          color:      'var(--text-primary)',
                          border:     '1px solid var(--border-subtle)',
                        }}
                      >
                        {value}
                      </span>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          )}

        </div>{/* end right panel */}
      </div>
    </div>
  )
}