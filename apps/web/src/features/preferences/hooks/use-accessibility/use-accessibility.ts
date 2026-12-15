import { useShallow } from 'zustand/react/shallow'
import { useAccessibilityStore } from '../../accessibility-store'
import type { AccessibilitySettings } from '../../types'
import { pickAccessibility } from '../../utils/pick-accessibility'

export function useAccessibility(): AccessibilitySettings {
  return useAccessibilityStore(useShallow(pickAccessibility))
}
