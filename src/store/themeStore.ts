import { create } from 'zustand'

export interface ThemeOption {
  id: string
  label: string
  group: 'light' | 'dark'
  /** Swatch colors for the switcher UI - raw hex, sampled from this theme's --background/--primary. */
  swatchBackground: string
  swatchPrimary: string
}

// Keep in sync with the `html[data-theme="..."]` blocks in src/index.css -
// adding a new theme means adding both a CSS block there and an entry here.
export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'light', label: 'Default Light', group: 'light', swatchBackground: '#faf6ef', swatchPrimary: '#1f7a4d' },
  { id: 'warm', label: 'Terracotta', group: 'light', swatchBackground: '#f7ece0', swatchPrimary: '#c2491f' },
  { id: 'ocean', label: 'Ocean', group: 'light', swatchBackground: '#eef6f9', swatchPrimary: '#13688c' },
  { id: 'dark', label: 'Default Dark', group: 'dark', swatchBackground: '#13161c', swatchPrimary: '#3cad79' },
  { id: 'midnight', label: 'Midnight', group: 'dark', swatchBackground: '#0a0c16', swatchPrimary: '#4f6fe0' },
  { id: 'espresso', label: 'Espresso', group: 'dark', swatchBackground: '#19140f', swatchPrimary: '#c9821f' },
]

const THEME_IDS = THEME_OPTIONS.map((t) => t.id)
const STORAGE_KEY = 'dineflow_theme'
const DEFAULT_THEME = 'light'

function isValidTheme(value: string | null): value is string {
  return !!value && THEME_IDS.includes(value)
}

function readInitialTheme(): string {
  // The inline script in index.html already set document.documentElement's
  // data-theme before React mounted (to avoid a flash of the wrong theme) -
  // this just reads that same value back into state rather than guessing
  // independently, so the two can never disagree.
  const fromDom = document.documentElement.dataset.theme ?? null
  if (isValidTheme(fromDom)) return fromDom
  return DEFAULT_THEME
}

interface ThemeState {
  theme: string
  setTheme: (theme: string) => void
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: readInitialTheme(),
  setTheme: (theme) => {
    if (!isValidTheme(theme)) return
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Best-effort only (private browsing / storage disabled) - the choice
      // just won't persist across reloads, theme switching itself still works.
    }
    set({ theme })
  },
}))
