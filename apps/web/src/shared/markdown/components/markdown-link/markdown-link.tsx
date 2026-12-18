import type { MarkdownLinkProps } from '../../types'
import { MarkdownMention } from '../markdown-mention'

export function MarkdownLink(props: MarkdownLinkProps) {
  const { children, href, 'data-mention-id': mentionId } = props

  if (mentionId) return <MarkdownMention userId={mentionId} />

  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}
