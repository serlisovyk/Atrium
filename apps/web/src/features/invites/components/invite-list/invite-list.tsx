import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { useInvitesQuery, useRevokeInviteMutation } from '../../queries'
import { InviteItem } from '../invite-item'
import styles from './invite-list.module.css'

export function InviteList() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { invites, isLoading, isError, refetch } = useInvitesQuery(slug)

  const { revokeInvite, isError: isRevokeFailed } = useRevokeInviteMutation(slug)

  return (
    <>
      {isRevokeFailed && <p role="alert">{t('invites.actionError')}</p>}
      {isLoading && <Spinner label={t('invites.loading')} />}
      {invites?.length === 0 && <p>{t('invites.empty')}</p>}
      {invites && invites.length > 0 && (
        <ul className={styles.list}>
          {invites.map((invite) => (
            <InviteItem key={invite.id} invite={invite} onRevoke={revokeInvite} />
          ))}
        </ul>
      )}
      {isError && !invites && (
        <div className={styles.error}>
          <p role="alert">{t('invites.loadError')}</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            {t('invites.retry')}
          </Button>
        </div>
      )}
    </>
  )
}
