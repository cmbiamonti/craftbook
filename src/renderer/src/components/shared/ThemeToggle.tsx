import React, { useState, useRef, useEffect } from 'react'
import { Sun, Moon, Monitor, ChevronDown } from 'lucide-react'
import { useThemeStore, ThemeMode } from '../../store/themeStore'
import { clsx } from 'clsx'

// ─── Icona per ogni modalità ──────────────────────────────────────────────────
const icons: Record<ThemeMode, React.ReactNode> = {
  light:  <Sun   className="w-4 h-4" />,
  dark:   <Moon  className="w-4 h-4" />,
  system: <Monitor className="w-4 h-4" />,
}

// ─── Toggle semplice (solo dark/light) ───────────────────────────────────────
export const ThemeToggle: React.FC<{ className?: string }> = ({ className }) => {
  const { resolved, toggle } = useThemeStore()

  return (
    <button
      onClick={toggle}
      title={resolved === 'dark' ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
      className={clsx(
        'relative w-14 h-7 rounded-full border transition-all duration-300 cursor-pointer',
        'flex items-center px-1',
        resolved === 'dark'
          ? 'bg-stone-800 border-stone-600'
          : 'bg-amber-100  border-amber-300',
        className
      )}
    >
      {/* Track icons */}
      <span className={clsx(
        'absolute left-1.5 transition-opacity duration-200',
        resolved === 'dark' ? 'opacity-100' : 'opacity-0'
      )}>
        <Moon className="w-3.5 h-3.5 text-craft-400" />
      </span>
      <span className={clsx(
        'absolute right-1.5 transition-opacity duration-200',
        resolved === 'light' ? 'opacity-100' : 'opacity-0'
      )}>
        <Sun className="w-3.5 h-3.5 text-amber-500" />
      </span>

      {/* Thumb */}
      <span className={clsx(
        'relative z-10 w-5 h-5 rounded-full shadow-md transition-all duration-300',
        resolved === 'dark'
          ? 'translate-x-0  bg-stone-300'
          : 'translate-x-7  bg-amber-400'
      )} />
    </button>
  )
}

// ─── Selettore a 3 opzioni (dark / light / system) ───────────────────────────
interface ThemeSelectorProps {
  className?: string
  compact?:   boolean
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  className,
  compact = false,
}) => {
  const { mode, resolved, setMode } = useThemeStore()
  const [open, setOpen]   = useState(false)
  const ref               = useRef<HTMLDivElement>(null)

  // Chiudi al click esterno
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const options: { value: ThemeMode; labelIt: string; labelEn: string }[] = [
    { value: 'dark',   labelIt: 'Scuro',   labelEn: 'Dark'   },
    { value: 'light',  labelIt: 'Chiaro',  labelEn: 'Light'  },
    { value: 'system', labelIt: 'Sistema', labelEn: 'System' },
  ]

  return (
    <div ref={ref} className={clsx('relative', className)}>
      {/* Trigger button */}
      <button
        onClick={() => setOpen(prev => !prev)}
        className={clsx(
          'flex items-center gap-2 rounded-xl border transition-all duration-200',
          'focus:outline-none focus:ring-2 focus:ring-craft-500/40',
          compact ? 'px-2.5 py-1.5' : 'px-3 py-2',
          resolved === 'dark'
            ? 'bg-stone-800 border-stone-600 text-stone-300 hover:border-stone-400 hover:text-stone-100'
            : 'bg-white      border-stone-300 text-stone-600 hover:border-stone-400 hover:text-stone-900 shadow-sm'
        )}
      >
        <span className={resolved === 'dark' ? 'text-craft-400' : 'text-amber-500'}>
          {icons[mode]}
        </span>
        {!compact && (
          <>
            <span className="text-sm font-medium">
              {options.find(o => o.value === mode)?.labelIt}
            </span>
            <ChevronDown className={clsx(
              'w-3.5 h-3.5 transition-transform duration-200',
              open && 'rotate-180'
            )} />
          </>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className={clsx(
          'absolute right-0 mt-2 w-40 rounded-xl border shadow-xl z-50',
          'overflow-hidden',
          resolved === 'dark'
            ? 'bg-stone-800 border-stone-700'
            : 'bg-white      border-stone-200'
        )}>
          {options.map(opt => (
            <button
              key={opt.value}
              onClick={() => { setMode(opt.value); setOpen(false) }}
              className={clsx(
                'w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors text-left',
                mode === opt.value
                  ? resolved === 'dark'
                    ? 'bg-craft-800/60 text-craft-300'
                    : 'bg-craft-50     text-craft-700'
                  : resolved === 'dark'
                    ? 'text-stone-300 hover:bg-stone-700 hover:text-stone-100'
                    : 'text-stone-600 hover:bg-stone-50  hover:text-stone-900'
              )}
            >
              <span className={clsx(
                mode === opt.value
                  ? 'text-craft-400'
                  : resolved === 'dark' ? 'text-stone-500' : 'text-stone-400'
              )}>
                {icons[opt.value]}
              </span>
              <span className="font-medium">{opt.labelIt}</span>
              {mode === opt.value && (
                <span className="ml-auto text-craft-400 text-xs">✓</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Versione a pills (per la pagina Settings) ────────────────────────────────
export const ThemePills: React.FC<{ className?: string }> = ({ className }) => {
  const { mode, resolved, setMode } = useThemeStore()

  const options: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: 'light',  label: 'Chiaro',  icon: <Sun     className="w-4 h-4" /> },
    { value: 'dark',   label: 'Scuro',   icon: <Moon    className="w-4 h-4" /> },
    { value: 'system', label: 'Sistema', icon: <Monitor className="w-4 h-4" /> },
  ]

  return (
    <div className={clsx('grid grid-cols-3 gap-3', className)}>
      {options.map(opt => (
        <button
          key={opt.value}
          onClick={() => setMode(opt.value)}
          className={clsx(
            'flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all font-medium text-sm',
            mode === opt.value
              ? 'border-craft-500 bg-craft-500/10 text-craft-400'
              : resolved === 'dark'
                ? 'border-stone-700 text-stone-400 hover:border-stone-500 hover:text-stone-200'
                : 'border-stone-200 text-stone-500 hover:border-stone-300 hover:text-stone-700 bg-white'
          )}
        >
          {opt.icon}
          {opt.label}
          {mode === opt.value && (
            <span className="text-[10px] text-craft-400 font-normal">attivo</span>
          )}
        </button>
      ))}
    </div>
  )
}