/**
 * useT — reactive i18n hook for CraftBook.
 *
 * Separated from index.ts to avoid circular dependencies:
 *   index.ts  →  (no store dependency)
 *   useT.ts   →  appStore + index.ts
 *
 * Usage in any component:
 *   import { useT } from '../../i18n/useT'
 *   const t = useT()
 */
import { useAppStore }    from '../store/appStore'
import { translations }   from './index'
import type { Translations } from './index'

export function useT(): Translations {
  // currentLang is a dedicated Zustand atom.
  // When the user changes language in Settings, setCurrentLang() updates
  // this atom synchronously → all components using useT() re-render.
  const currentLang = useAppStore(state => state.currentLang)
  return (translations[currentLang] ?? translations['it']) as unknown as Translations
}