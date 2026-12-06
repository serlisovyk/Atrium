import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { useInvitesQuery } from '../../queries'
import styles from './invites-overview.module.css'

export function InvitesOverview() {
  const { t } = useTranslation()

  const headingId = useId()

  const { slug } = useWorkspace()

  const { invites, isPending, isError, refetch } = useInvitesQuery(slug)

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('invites.overview.title')}
      </h2>
      {isPending && <Spinner label={t('invites.loading')} />}
      {invites?.length === 0 && <p>{t('invites.empty')}</p>}
      {invites && invites.length > 0 && (
        <p>{t('invites.overview.active', { count: invites.length })}</p>
      )}
      {isError && (
        <LoadError
          message={t('invites.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
      <Link to={ROUTES.MEMBERS} params={{ slug }}>
        {t('invites.overview.manage')}
      </Link>
    </section>
  )
}
