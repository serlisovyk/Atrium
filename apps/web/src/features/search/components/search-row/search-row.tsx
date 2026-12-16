import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import type { SearchRowProps } from '../../types'
import styles from './search-row.module.css'

export function SearchRow(props: SearchRowProps) {
  const { icon, code, title, meta, snippet, hotkey, isArchived = false } = props

  const { t } = useTranslation()

  return (
    <>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.body}>
        <span className={styles.heading}>
          {code && <Badge>{code}</Badge>}
          <span className={styles.title}>{title}</span>
          {isArchived && <Badge>{t('search.archived')}</Badge>}
        </span>
        {meta && <span className={styles.detail}>{meta}</span>}
        {snippet && <span className={styles.detail}>{snippet}</span>}
      </span>
      {hotkey && ' '}
      {hotkey && <span className={styles.hotkey}>{hotkey}</span>}
    </>
  )
}
