import { NESTED_LIST_TAGS } from '../../constants'
import type { MarkdownNode, MarkdownNodeChild } from '../../types'

function getText(child: MarkdownNodeChild): string {
  if (child.type === 'text') return child.value

  if (child.type !== 'element') return ''

  if (NESTED_LIST_TAGS.includes(child.tagName)) return ''

  return child.children.map(getText).join('')
}

export function getTaskItemLabel(item: MarkdownNode) {
  return item.children.map(getText).join('').trim()
}
