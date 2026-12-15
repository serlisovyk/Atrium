import { useAccessibilityStore } from '../../accessibility-store'
import type { AccessibilitySettings } from '../../types'
import { useSavePreferences } from '../use-save-preferences'

export function useSetAccessibility() {
  const setAccessibility = useAccessibilityStore((state) => state.setAccessibility)

  const savePreferences = useSavePreferences()

  return (changes: Partial<AccessibilitySettings>) => {
    setAccessibility(changes)
    savePreferences(changes)
  }
}
