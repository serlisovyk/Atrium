import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Card, LoadError, Spinner } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { useRecentAuditEventsQuery } from '../../queries'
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
      {isPending && <Spinner label={t('audit.loading')} />}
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
