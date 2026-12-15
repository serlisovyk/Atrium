import type { LucideIcon } from 'lucide-react'
import type { TextSize, User } from '@atrium/shared'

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

export interface AccessibilitySwitchProps {
  icon: LucideIcon
  label: string
  hint: string
  isChecked: boolean
  onChange: (isChecked: boolean) => void
}

export interface TextSizeCardProps {
  name: string
  size: TextSize
  label: string
  percent: number
  isChecked: boolean
  onSelect: () => void
}

export interface AccessibilityDialogProps {
  isOpen: boolean
  onClose: () => void
}
