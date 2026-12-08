import type { PropsWithChildren } from 'react'

export interface SkeletonListProps extends PropsWithChildren {
  label: string
  count: number
}
