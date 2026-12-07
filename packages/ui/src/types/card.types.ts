import type { PropsWithChildren, ReactNode } from 'react'

export interface CardProps extends PropsWithChildren {
  title: string
  footer?: ReactNode
}
