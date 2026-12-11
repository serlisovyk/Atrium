export const RELOAD_STAMP_KEY = 'atrium.reloadedAt'

export const RELOAD_GUARD_MS = 10_000

export const STALE_BUNDLE_MESSAGES = [
  'Failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'Importing a module script failed',
  'Unable to preload CSS',
] as const
