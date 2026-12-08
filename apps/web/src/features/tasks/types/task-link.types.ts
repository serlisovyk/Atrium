import type { PropsWithChildren } from 'react'

export interface TaskLinkProps extends PropsWithChildren {
  projectKey: string
  number: number
  isReplace?: boolean
  className?: string
}
