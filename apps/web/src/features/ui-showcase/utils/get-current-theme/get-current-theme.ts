import { DARK_SCHEME_QUERY } from '../../constants'
import type { ShowcaseTheme } from '../../types'
import { getThemeAttribute } from '../get-theme-attribute'

export function getCurrentTheme(): ShowcaseTheme {
  const attribute = getThemeAttribute()

  if (attribute !== 'system') return attribute

  return window.matchMedia(DARK_SCHEME_QUERY).matches ? 'dark' : 'light'
}
