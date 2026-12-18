import { findMentions, type Mention } from '@atrium/shared'
import {
  MENTION_AT,
  MENTION_ID_PROPERTY,
  MENTION_LINK_OFFSET,
} from '../../constants'
import type { MentionTreeFile, MentionTreeNode } from '../../types'

function markMentions(node: MentionTreeNode, byLinkStart: Map<number, Mention>) {
  const { children = [] } = node

  children.forEach((child, index) => {
    const mention = byLinkStart.get(child.position?.start.offset ?? -1)

    const isMention =
      child.type === 'link' && mention && child.position?.end.offset === mention.end

    if (!isMention) {
      markMentions(child, byLinkStart)

      return
    }

    const previous = children[index - 1]

    if (previous?.type === 'text' && previous.value?.endsWith(MENTION_AT)) {
      previous.value = previous.value.slice(0, -MENTION_AT.length)
    }

    child.data = { hProperties: { [MENTION_ID_PROPERTY]: mention.userId } }
  })
}

export function remarkMentions() {
  return (tree: MentionTreeNode, file: MentionTreeFile) => {
    const mentions = findMentions(String(file.value))

    if (mentions.length === 0) return

    const byLinkStart = new Map(
      mentions.map((mention) => [mention.start + MENTION_LINK_OFFSET, mention]),
    )

    markMentions(tree, byLinkStart)
  }
}
