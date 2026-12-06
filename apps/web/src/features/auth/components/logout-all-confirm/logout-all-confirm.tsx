import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useLogoutAll } from '../../hooks'
import type { LogoutAllConfirmProps } from '../../types'
import styles from './logout-all-confirm.module.css'

export function LogoutAllConfirm({ onCancel }: LogoutAllConfirmProps) {
  const { t } = useTranslation()

  const { logoutAll, isPending, isError } = useLogoutAll()

  return (
    <div className={styles.confirm}>
      <p>{t('auth.sessions.question')}</p>
      {isError && <p role="alert">{t('errors.form.GENERAL')}</p>}
      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel}>
          {t('auth.sessions.cancel')}
        </Button>
        <Button variant="primary" disabled={isPending} onClick={logoutAll}>
          {t('auth.sessions.confirm')}
        </Button>
      </div>
    </div>
  )
}
