import { storedAccessibilitySchema } from '@features/preferences/schemas'
import type { AccessibilityState } from '@features/preferences/types'

export function mergeStoredAccessibility(
  persisted: unknown,
  current: AccessibilityState,
): AccessibilityState {
  const stored = storedAccessibilitySchema.safeParse(persisted)

  if (!stored.success) return current

  return { ...current, ...stored.data }
}
