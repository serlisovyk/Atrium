import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { useInvites, useRevokeInviteMutation } from '../../hooks'
import { InviteItem } from '../invite-item'
import styles from './invite-list.module.css'

export function InviteList() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { data, isPending, isError, refetch } = useInvites(slug)

  const { isError: isRevokeFailed, mutate: revoke } = useRevokeInviteMutation(slug)

  return (
    <>
      {isRevokeFailed && <p role="alert">{t('invites.actionError')}</p>}
      {isPending && <Spinner label={t('invites.loading')} />}
      {data?.invites.length === 0 && <p>{t('invites.empty')}</p>}
      {data && data.invites.length > 0 && (
        <ul className={styles.list}>
          {data.invites.map((invite) => (
            <InviteItem key={invite.id} invite={invite} onRevoke={revoke} />
          ))}
        </ul>
      )}
      {isError && !data && (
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
