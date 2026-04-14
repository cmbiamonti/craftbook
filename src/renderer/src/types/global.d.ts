import type { CraftBookAPI } from '../../../main/preload'

declare global {
  interface Window {
    craftbook: CraftBookAPI
  }
}

export {}