import type { ComponentPropsWithoutRef } from 'react'
import type { ExtraProps } from 'react-markdown'

export interface MarkdownListItemProps
  extends ComponentPropsWithoutRef<'li'>, ExtraProps {}
