import type { PropsWithChildren } from 'react'

export interface PopoverChipProps extends PropsWithChildren {
  label: string
  valueText?: string
  hasError?: boolean
}
