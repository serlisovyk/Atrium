import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Card, LoadError, SkeletonList } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { SKELETON_OVERVIEW_ROWS } from '@shared/constants'
import { useRecentAuditEventsQuery } from '../../queries'
import { AuditItemSkeleton } from '../audit-item-skeleton'
import { AuditList } from '../audit-list'

export function RecentEvents() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { events, isPending, isError, refetch } = useRecentAuditEventsQuery(slug)

  return (
    <Card
      title={t('audit.recent.title')}
      footer={
        <Link to={ROUTES.LOG} params={{ slug }}>
          {t('audit.recent.all')}
        </Link>
      }
    >
      {isPending && (
        <SkeletonList label={t('audit.loading')} count={SKELETON_OVERVIEW_ROWS}>
          <AuditItemSkeleton />
        </SkeletonList>
      )}
      {events?.length === 0 && <p>{t('audit.empty')}</p>}
      {events && events.length > 0 && <AuditList events={events} />}
      {isError && (
        <LoadError
          message={t('audit.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
    </Card>
  )
}
