import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { useRecentAuditEventsQuery } from '../../queries'
import { AuditList } from '../audit-list'
import styles from './recent-events.module.css'

export function RecentEvents() {
  const { t } = useTranslation()

  const headingId = useId()

  const { slug } = useWorkspace()

  const { events, isPending, isError, refetch } = useRecentAuditEventsQuery(slug)

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('audit.recent.title')}
      </h2>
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
      <Link to={ROUTES.LOG} params={{ slug }}>
        {t('audit.recent.all')}
      </Link>
    </section>
  )
}
