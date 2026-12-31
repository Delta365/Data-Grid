import type { GridTheme } from './types'

/** Light or dark when it is fixed. With "app" there is nothing to set, because the colours follow the app. */
export function fixedTheme(theme: GridTheme) {
  return theme === 'app' ? undefined : theme
}
