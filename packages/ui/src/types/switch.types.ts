import type { LucideIcon } from 'lucide-react'

export interface SwitchProps {
  icon?: LucideIcon
  label: string
  description?: string
  isChecked: boolean
  onChange: (isChecked: boolean) => void
  isDisabled?: boolean
}
