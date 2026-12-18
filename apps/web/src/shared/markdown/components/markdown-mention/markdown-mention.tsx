import { use } from 'react'
import { useTranslation } from 'react-i18next'
import { MentionDirectoryContext } from '@shared/mentions'
import type { MarkdownMentionProps } from '../../types'
import styles from './markdown-mention.module.css'

export function MarkdownMention({ userId }: MarkdownMentionProps) {
  const { t } = useTranslation()

  const { names, currentUserId } = use(MentionDirectoryContext)

  const name = names.get(userId) ?? t('markdown.unknownMention')

  return (
    <span
      className={styles.mention}
      data-own={userId === currentUserId || undefined}
    >
      @{name}
    </span>
  )
}
