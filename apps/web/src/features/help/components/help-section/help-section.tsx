import { useTranslation } from 'react-i18next'
import { useCurrentLanguage } from '@shared/hooks'
import { Markdown } from '@shared/markdown'
import type { HelpSectionProps } from '../../types'
import { getHelpText } from '../../utils'
import styles from './help-section.module.css'

export function HelpSection({ section, children }: HelpSectionProps) {
  const { t } = useTranslation()

  const language = useCurrentLanguage()

  return (
    <article className={styles.section} data-content-width="narrow">
      <h1 className={styles.title}>{t(section.titleKey)}</h1>
      <Markdown>{getHelpText(section.id, language)}</Markdown>
      {children}
    </article>
  )
}
