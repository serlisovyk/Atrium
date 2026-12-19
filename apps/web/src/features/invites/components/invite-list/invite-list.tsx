import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { ShowMoreButton } from '@shared/components/show-more-button'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useRowMotion } from '@shared/hooks'
import { useWorkspace } from '@features/workspaces'
import { useInvitesQuery, useRevokeInviteMutation } from '../../queries'
import { InviteItem } from '../invite-item'
import { InviteItemSkeleton } from '../invite-item-skeleton'
import styles from './invite-list.module.css'

export function InviteList() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { invites, hasMore, isLoadingMore, isPending, isError, loadMore, refetch } =
    useInvitesQuery(slug)

  const { revokeInvite, isError: isRevokeFailed } = useRevokeInviteMutation(slug)

  const { getRowMotion } = useRowMotion({ ids: invites?.map(({ id }) => id) })

  return (
    <>
      {isRevokeFailed && <p role="alert">{t('invites.actionError')}</p>}
      {isPending && (
        <SkeletonList label={t('invites.loading')} count={SKELETON_LIST_ROWS}>
          <InviteItemSkeleton />
        </SkeletonList>
      )}
      {invites?.length === 0 && <p>{t('invites.empty')}</p>}
      {invites && invites.length > 0 && (
        <ul className={styles.list}>
          {invites.map((invite) => (
            <InviteItem
              key={invite.id}
              invite={invite}
              motion={getRowMotion(invite.id)}
              onRevoke={revokeInvite}
            />
          ))}
        </ul>
      )}
      {hasMore && <ShowMoreButton isLoading={isLoadingMore} onClick={loadMore} />}
      {isError && !invites && (
        <LoadError
          message={t('invites.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
    </>
  )
}
