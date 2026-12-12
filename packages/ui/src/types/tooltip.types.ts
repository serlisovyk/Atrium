import type { PropsWithChildren, ReactNode } from 'react'

export type TooltipPlacement = 'top' | 'right' | 'bottom'

export interface TooltipProps extends PropsWithChildren {
  label: ReactNode
  hint?: ReactNode
  isDisabled?: boolean
  placement?: TooltipPlacement
}
