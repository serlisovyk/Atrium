import ReactMarkdown from 'react-markdown'
import { MARKDOWN_COMPONENTS, MARKDOWN_PLUGINS } from '../../constants'
import { MarkdownToggleContext } from '../../contexts'
import type { MarkdownProps } from '../../types'
import { toggleTaskItem } from '../../utils'
import styles from './markdown.module.css'

export function Markdown({ children, onChange }: MarkdownProps) {
  const toggle =
    onChange &&
    ((offset: number) => {
      const next = toggleTaskItem(children, offset)

      if (next !== children) onChange(next)
    })

  return (
    <div className={styles.markdown}>
      <MarkdownToggleContext value={toggle ?? null}>
        <ReactMarkdown
          remarkPlugins={MARKDOWN_PLUGINS}
          components={MARKDOWN_COMPONENTS}
        >
          {children}
        </ReactMarkdown>
      </MarkdownToggleContext>
    </div>
  )
}
