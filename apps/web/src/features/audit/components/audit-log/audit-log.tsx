import { useTranslation } from 'react-i18next'
import { Button, EmptyState, LoadError, SkeletonList } from '@atrium/ui'
import { Pager } from '@shared/components/pager'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { AuditItemSkeleton } from '../audit-item-skeleton'
import { AuditList } from '../audit-list'
import type { AuditLogProps } from '../../types'
import styles from './audit-log.module.css'

export function AuditLog(props: AuditLogProps) {
  const {
    events,
    page,
    pageCount,
    isPending,
    isError,
    isFiltered,
    filters,
    onPageChange,
    onRetry,
    onReset,
  } = props

  const { t } = useTranslation()

  const isEmpty = events?.length === 0

  return (
    <div className={styles.log}>
      {filters}
      {isPending && (
        <SkeletonList label={t('audit.loading')} count={SKELETON_LIST_ROWS}>
          <AuditItemSkeleton />
        </SkeletonList>
      )}
      {isEmpty && !isFiltered && <EmptyState title={t('audit.empty')} />}
      {isEmpty && isFiltered && (
        <EmptyState
          title={t('common.filters.notFound.title')}
          description={t('common.filters.notFound.description')}
          action={
            <Button type="button" variant="secondary" onClick={onReset}>
              {t('common.filters.reset')}
            </Button>
          }
        />
      )}
      {events && events.length > 0 && (
        <AuditList events={events} hasMotion scope={String(page)} />
      )}
      {isError && !events && (
        <LoadError
          message={t('audit.loadError')}
          retryLabel={t('common.retry')}
          onRetry={onRetry}
        />
      )}
      <Pager page={page} pageCount={pageCount} onPageChange={onPageChange} />
    </div>
  )
}
