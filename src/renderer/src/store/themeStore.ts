import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeMode = 'dark' | 'light' | 'system'

interface ThemeState {
  mode:     ThemeMode
  resolved: 'dark' | 'light'
  setMode:  (mode: ThemeMode) => void
  toggle:   () => void
  init:     () => void
}

/** Rimuove dark/light da <html> e aggiunge la classe corretta */
function applyToDOM(resolved: 'dark' | 'light') {
  const root = document.documentElement
  root.classList.remove('dark', 'light')
  root.classList.add(resolved)
  // Aggiorna anche il meta color-scheme
  root.style.colorScheme = resolved
}

function resolveMode(mode: ThemeMode): 'dark' | 'light' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }
  return mode
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      mode:     'dark',
      resolved: 'dark',

      setMode: (mode) => {
        const resolved = resolveMode(mode)
        applyToDOM(resolved)
        set({ mode, resolved })
        // Comunica al main process Electron (per nativeTheme)
        try {
          window.craftbook?.theme?.set(resolved)
        } catch {}
      },

      toggle: () => {
        const next = get().resolved === 'dark' ? 'light' : 'dark'
        get().setMode(next)
      },

      init: () => {
        const { mode } = get()
        const resolved = resolveMode(mode)
        applyToDOM(resolved)
        set({ resolved })

        // Ascolta cambiamenti preferenza sistema
        const mq = window.matchMedia('(prefers-color-scheme: dark)')
        const listener = () => {
          if (get().mode === 'system') {
            const newResolved = mq.matches ? 'dark' : 'light'
            applyToDOM(newResolved)
            set({ resolved: newResolved })
          }
        }
        mq.addEventListener('change', listener)
      },
    }),
    {
      name:       'craftbook-theme',
      partialize: (state) => ({ mode: state.mode }),
    }
  )
)