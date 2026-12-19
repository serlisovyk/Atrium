import type { ComponentProps } from 'react'
import type { BoardCardData } from './board-column-data.types'

export interface BoardCardContentProps extends Pick<
  ComponentProps<'a'>,
  'aria-describedby'
> {
  card: BoardCardData
  projectKey: string
  projectName?: string
  isLifted?: boolean
  isPrefetchPaused?: boolean
  linkRef?: (element: HTMLElement | null) => void
}
