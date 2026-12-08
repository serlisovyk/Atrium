import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Card, LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { useInvitesQuery } from '../../queries'

export function InvitesOverview() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { invites, isPending, isError, refetch } = useInvitesQuery(slug)

  return (
    <Card
      title={t('invites.overview.title')}
      footer={
        <Link to={ROUTES.MEMBERS} params={{ slug }}>
          {t('invites.overview.manage')}
        </Link>
      }
    >
      {isPending && (
        <SkeletonList label={t('invites.loading')} count={1}>
          <Skeleton />
        </SkeletonList>
      )}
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
    </Card>
  )
}
