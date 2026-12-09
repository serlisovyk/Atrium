import type { PropsWithChildren } from 'react'

export type SkeletonListDirection = 'column' | 'row'

export interface SkeletonListProps extends PropsWithChildren {
  label: string
  count: number
  direction?: SkeletonListDirection
}
