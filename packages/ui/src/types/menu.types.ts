import type { PropsWithChildren, ReactNode } from 'react'

export interface MenuProps extends PropsWithChildren {
  label: string
  trigger: ReactNode
  tooltip?: string
}
