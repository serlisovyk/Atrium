import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import { useJoinInvite } from '../../hooks'
import type { InviteJoinProps } from '../../types'
import styles from './invite-join.module.css'

export function InviteJoin({ token }: InviteJoinProps) {
  const { t } = useTranslation()

  const { join, isPending, isFull, isFailed } = useJoinInvite(token)

  return (
    <div className={styles.join}>
      {isFull && !isPending && (
        <p role="alert">{t('errors.form.WORKSPACE_MEMBERS_LIMIT')}</p>
      )}
      {isFailed && !isPending && <p role="alert">{t('invite.joinError')}</p>}
      <Button variant="primary" disabled={isPending} onClick={join}>
        {isPending && <Spinner label={t('forms.pending')} />}
        {t('invite.join')}
      </Button>
    </div>
  )
}
