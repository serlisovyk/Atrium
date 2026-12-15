import { Contrast, Underline, Wind } from 'lucide-react'
import { DEFAULT_TEXT_SIZE } from '@atrium/shared'
import type { TextSize } from '@atrium/shared'
import type { AccessibilitySettings } from '../types'

export { DEFAULT_TEXT_SIZE, TEXT_SIZES } from '@atrium/shared'

export const ACCESSIBILITY_STORAGE_KEY = 'atrium.accessibility'

export const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  textSize: DEFAULT_TEXT_SIZE,
  highContrast: false,
  underlineLinks: false,
  reduceMotion: false,
}

export const ACCESSIBILITY_SWITCHES = [
  { name: 'highContrast', icon: Contrast },
  { name: 'underlineLinks', icon: Underline },
  { name: 'reduceMotion', icon: Wind },
] as const

export const TEXT_SIZE_PERCENT = {
  standard: 100,
  large: 112,
  xlarge: 125,
} as const satisfies Record<TextSize, number>
