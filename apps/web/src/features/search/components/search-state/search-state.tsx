import { useTranslation } from 'react-i18next'
import { LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import type { SearchStateProps } from '../../types'
import styles from './search-state.module.css'

export function SearchState({ state, searchTerm, onRetry }: SearchStateProps) {
  const { t } = useTranslation()

  switch (state) {
    case 'start':
      return <p className={styles.message}>{t('search.start')}</p>
    case 'short':
      return <p className={styles.message}>{t('search.short')}</p>
    case 'empty':
      return <p className={styles.message}>{t('search.empty', { searchTerm })}</p>
    case 'error':
      return (
        <LoadError
          message={t('search.error')}
          retryLabel={t('search.retry')}
          onRetry={onRetry}
        />
      )
    case 'loading':
      return (
        <SkeletonList label={t('search.loading')} count={SKELETON_LIST_ROWS}>
          <Skeleton />
        </SkeletonList>
      )
    default:
      return null
  }
}
