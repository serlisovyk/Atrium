import type { ComponentPropsWithoutRef } from 'react'

export interface MarkdownMentionProps {
  userId: string
}

export interface MarkdownLinkProps extends ComponentPropsWithoutRef<'a'> {
  'data-mention-id'?: string
}
