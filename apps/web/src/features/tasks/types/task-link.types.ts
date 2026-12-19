import type { ComponentProps, PropsWithChildren } from 'react'

export interface TaskLinkProps
  extends PropsWithChildren, Pick<ComponentProps<'a'>, 'ref' | 'aria-describedby'> {
  projectKey: string
  number: number
  isReplace?: boolean
  isPrefetchPaused?: boolean
  className?: string
}
