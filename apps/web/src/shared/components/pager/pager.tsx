import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import type { PagerProps } from '../types'
import styles from './pager.module.css'

export function Pager(props: PagerProps) {
  const { page, pageCount, onPageChange } = props

  const { t } = useTranslation()

  if (pageCount <= 1) return null

  return (
    <nav aria-label={t('common.pager.label')} className={styles.pager}>
      <Button
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        {t('common.pager.previous')}
      </Button>
      <p>{t('common.pager.status', { page, total: pageCount })}</p>
      <Button
        variant="secondary"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        {t('common.pager.next')}
      </Button>
    </nav>
  )
}
