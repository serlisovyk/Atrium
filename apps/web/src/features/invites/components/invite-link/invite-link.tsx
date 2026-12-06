import { useTranslation } from 'react-i18next'
import { Button, TextField } from '@atrium/ui'
import { useCopyText } from '@shared/hooks'
import type { InviteLinkProps } from '../../types'
import styles from './invite-link.module.css'

export function InviteLink({ link, onDone }: InviteLinkProps) {
  const { t } = useTranslation()

  const { isCopied, isFailed, copy } = useCopyText()

  return (
    <div className={styles.link}>
      <TextField
        label={t('invites.link.label')}
        hint={t('invites.link.hint')}
        value={link}
        readOnly
        onFocus={(event) => event.currentTarget.select()}
      />
      {isCopied && <p role="status">{t('invites.link.copied')}</p>}
      {isFailed && <p role="alert">{t('invites.link.copyError')}</p>}
      <div className={styles.buttons}>
        <Button variant="secondary" onClick={onDone}>
          {t('invites.link.done')}
        </Button>
        <Button variant="primary" onClick={() => void copy(link)}>
          {t('invites.link.copy')}
        </Button>
      </div>
    </div>
  )
}
