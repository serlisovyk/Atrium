import type { PropsWithChildren, ReactNode } from 'react'

export interface TooltipProps extends PropsWithChildren {
  label: string
  hint?: ReactNode
  isDisabled?: boolean
}
