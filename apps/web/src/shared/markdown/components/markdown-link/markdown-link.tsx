import { InsideLinkContext } from '../../contexts'
import type { MarkdownLinkProps } from '../../types'
import { MarkdownMention } from '../markdown-mention'

export function MarkdownLink(props: MarkdownLinkProps) {
  const { children, href, 'data-mention-id': mentionId } = props

  if (mentionId) return <MarkdownMention userId={mentionId} />

  if (!href) return <span>{children}</span>

  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      <InsideLinkContext value>{children}</InsideLinkContext>
    </a>
  )
}
