import type { ComponentProps, ReactNode } from 'react'
import type { Status } from '@atrium/shared'

export interface BoardColumnFrameProps extends ComponentProps<'section'> {
  status: Status
  count: number
  titleContent?: ReactNode
  headingProps?: ComponentProps<'div'>
  isDraggable?: boolean
  actions?: ReactNode
  notice?: string
}
