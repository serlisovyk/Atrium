import type { User } from '@atrium/shared'

export type AccessibilitySettings = Pick<
  User,
  'textSize' | 'highContrast' | 'underlineLinks' | 'reduceMotion'
>

export type AccountPreferences = AccessibilitySettings &
  Pick<User, 'language' | 'theme'>

export interface AccessibilityState extends AccessibilitySettings {
  setAccessibility: (changes: Partial<AccessibilitySettings>) => void
  resetAccessibility: () => void
}
