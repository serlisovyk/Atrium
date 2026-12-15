import { useAccessibilityStore } from '../../accessibility-store'
import { DEFAULT_ACCESSIBILITY } from '../../constants'
import { useSavePreferences } from '../use-save-preferences'

export function useResetAccessibility() {
  const resetAccessibility = useAccessibilityStore(
    (state) => state.resetAccessibility,
  )

  const savePreferences = useSavePreferences()

  return () => {
    resetAccessibility()
    savePreferences(DEFAULT_ACCESSIBILITY)
  }
}
