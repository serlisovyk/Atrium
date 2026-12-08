import ReactMarkdown from 'react-markdown'
import { MARKDOWN_COMPONENTS } from '../../constants'
import type { MarkdownProps } from '../../types'
import styles from './markdown.module.css'

export function Markdown({ children }: MarkdownProps) {
  return (
    <div className={styles.markdown}>
      <ReactMarkdown components={MARKDOWN_COMPONENTS}>{children}</ReactMarkdown>
    </div>
  )
}
