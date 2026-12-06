import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import { useJoinInvite } from '../../hooks'
import type { InviteJoinProps } from '../../types'
import styles from './invite-join.module.css'

export function InviteJoin({ token }: InviteJoinProps) {
  const { t } = useTranslation()

  const { join, isPending, isError } = useJoinInvite(token)

  return (
    <div className={styles.join}>
      {isError && !isPending && <p role="alert">{t('invite.joinError')}</p>}
      <Button variant="primary" disabled={isPending} onClick={join}>
        {isPending && <Spinner label={t('forms.pending')} />}
        {t('invite.join')}
      </Button>
    </div>
  )
}
