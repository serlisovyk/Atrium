import type { LucideIcon } from 'lucide-react'

export interface StatusActionButtonProps {
  icon: LucideIcon
  label: string
  isDisabled?: boolean
  onClick: () => void
}
