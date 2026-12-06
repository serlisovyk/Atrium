import type { PropsWithChildren } from 'react'

export interface TooltipProps extends PropsWithChildren {
  label: string
  hint?: string
  isDisabled?: boolean
}
