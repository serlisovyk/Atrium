import type { Components } from 'react-markdown'
import { MarkdownCheckbox } from '../components/markdown-checkbox'
import { MarkdownLink } from '../components/markdown-link'
import { MarkdownListItem } from '../components/markdown-list-item'

export const MARKDOWN_COMPONENTS: Components = {
  a: MarkdownLink,
  li: MarkdownListItem,
  input: MarkdownCheckbox,
}
