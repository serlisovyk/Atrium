import { use } from 'react'
import ReactMarkdown from 'react-markdown'
import { MARKDOWN_COMPONENTS, MARKDOWN_PLUGINS } from '../../constants'
import { MarkdownToggleContext, PictureWorkspaceContext } from '../../contexts'
import type { MarkdownProps } from '../../types'
import { findPictureIds, toggleTaskItem, transformMarkdownUrl } from '../../utils'
import { MarkdownPictures } from '../markdown-pictures'
import styles from './markdown.module.css'

export function Markdown({ children, onChange }: MarkdownProps) {
  const slug = use(PictureWorkspaceContext)

  const pictureIds = findPictureIds(children)

  const content = (
    <ReactMarkdown
      remarkPlugins={MARKDOWN_PLUGINS}
      components={MARKDOWN_COMPONENTS}
      urlTransform={transformMarkdownUrl}
    >
      {children}
    </ReactMarkdown>
  )

  const toggle =
    onChange &&
    ((offset: number) => {
      const next = toggleTaskItem(children, offset)

      if (next !== children) onChange(next)
    })

  return (
    <div className={styles.markdown}>
      <MarkdownToggleContext value={toggle ?? null}>
        {(!slug || pictureIds.length === 0) && content}
        {slug && pictureIds.length > 0 && (
          <MarkdownPictures slug={slug} ids={pictureIds}>
            {content}
          </MarkdownPictures>
        )}
      </MarkdownToggleContext>
    </div>
  )
}
