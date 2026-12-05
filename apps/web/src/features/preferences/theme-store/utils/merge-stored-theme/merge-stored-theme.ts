import { storedThemeSchema } from '@features/preferences/schemas'
import type { ThemeState } from '@features/preferences/types'

export function mergeStoredTheme(
  persisted: unknown,
  current: ThemeState,
): ThemeState {
  const stored = storedThemeSchema.safeParse(persisted)

  if (!stored.success) return current

  return { ...current, ...stored.data }
}
