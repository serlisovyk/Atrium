import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useWorkspace } from '@features/workspaces'
import { useInvitesQuery, useRevokeInviteMutation } from '../../queries'
import { InviteItem } from '../invite-item'
import { InviteItemSkeleton } from '../invite-item-skeleton'
import styles from './invite-list.module.css'

export function InviteList() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { invites, isPending, isError, refetch } = useInvitesQuery(slug)

  const { revokeInvite, isError: isRevokeFailed } = useRevokeInviteMutation(slug)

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
            <InviteItem key={invite.id} invite={invite} onRevoke={revokeInvite} />
          ))}
        </ul>
      )}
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
