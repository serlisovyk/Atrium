import type { AccessibilitySettings } from '../../types'

export function pickAccessibility(
  source: AccessibilitySettings,
): AccessibilitySettings {
  return {
    textSize: source.textSize,
    highContrast: source.highContrast,
    underlineLinks: source.underlineLinks,
    reduceMotion: source.reduceMotion,
  }
}
