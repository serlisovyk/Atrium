import type { PropsWithChildren, ReactNode } from 'react'

export interface TooltipProps extends PropsWithChildren {
  label: ReactNode
  hint?: ReactNode
  isDisabled?: boolean
}
