export type ThemePreference = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'geotech-theme'

export function getStoredTheme(): ThemePreference {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    if (val === 'light' || val === 'dark' || val === 'system') return val
  } catch {
    // Ignore storage access errors
  }
  return 'system'
}

export function resolveIsDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true
  if (pref === 'light') return false
  return typeof window !== 'undefined' && (window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false)
}

export function applyTheme(pref: ThemePreference): boolean {
  const isDark = resolveIsDark(pref)
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', isDark)
  }
  return isDark
}

export function saveAndApplyTheme(pref: ThemePreference): boolean {
  try {
    if (pref === 'system') localStorage.removeItem(STORAGE_KEY)
    else localStorage.setItem(STORAGE_KEY, pref)
  } catch {
    // Ignore storage access errors
  }
  return applyTheme(pref)
}
