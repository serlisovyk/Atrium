import { useTranslation } from 'react-i18next'
import { EmptyState, LoadError, SkeletonList } from '@atrium/ui'
import { Pager } from '@shared/components/pager'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { AuditItemSkeleton } from '../audit-item-skeleton'
import { AuditList } from '../audit-list'
import type { AuditLogProps } from '../../types'
import styles from './audit-log.module.css'

export function AuditLog(props: AuditLogProps) {
  const { events, page, pageCount, isPending, isError, onPageChange, onRetry } =
    props

  const { t } = useTranslation()

  return (
    <div className={styles.log}>
      {isPending && (
        <SkeletonList label={t('audit.loading')} count={SKELETON_LIST_ROWS}>
          <AuditItemSkeleton />
        </SkeletonList>
      )}
      {events?.length === 0 && <EmptyState title={t('audit.empty')} />}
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
