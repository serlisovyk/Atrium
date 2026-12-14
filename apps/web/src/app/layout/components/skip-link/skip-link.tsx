import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { MAIN_CONTENT_ID } from '@app/constants'
import styles from './skip-link.module.css'

export function SkipLink() {
  const { t } = useTranslation()

  const handleClick = (event: MouseEvent) => {
    event.preventDefault()

    document.getElementById(MAIN_CONTENT_ID)?.focus()
  }

  return (
    <a href={`#${MAIN_CONTENT_ID}`} className={styles.link} onClick={handleClick}>
      {t('shell.skipToContent')}
    </a>
  )
}
