import type { LucideIcon } from 'lucide-react'

export interface ActionButtonProps {
  icon: LucideIcon
  label: string
  isDisabled?: boolean
  onClick: () => void
}
