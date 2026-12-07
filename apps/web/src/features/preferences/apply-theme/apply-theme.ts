import { REDUCED_MOTION_QUERY } from '../constants'
import type { ApplyThemeOptions, Theme } from '../types'

function writeTheme(theme: Theme) {
  if (theme === 'system') {
    document.documentElement.removeAttribute('data-theme')
    return
  }

  document.documentElement.dataset.theme = theme
}

function canCrossFade() {
  return (
    'startViewTransition' in document &&
    !window.matchMedia(REDUCED_MOTION_QUERY).matches
  )
}

export function applyTheme(
  theme: Theme,
  { animated = true }: ApplyThemeOptions = {},
) {
  if ((document.documentElement.dataset.theme ?? 'system') === theme) return

  if (animated && canCrossFade()) {
    document.startViewTransition(() => writeTheme(theme))
    return
  }

  writeTheme(theme)
}
