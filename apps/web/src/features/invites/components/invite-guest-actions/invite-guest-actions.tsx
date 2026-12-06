import { Link, useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ROUTES } from '@shared/config'
import styles from './invite-guest-actions.module.css'

export function InviteGuestActions() {
  const { t } = useTranslation()

  const href = useLocation({ select: (location) => location.href })

  return (
    <div className={styles.guest}>
      <p className={styles.hint}>{t('invite.guestHint')}</p>
      <div className={styles.actions}>
        <Link
          to={ROUTES.REGISTER}
          search={{ redirect: href }}
          className={styles.primary}
        >
          {t('auth.login.toRegister')}
        </Link>
        <Link
          to={ROUTES.LOGIN}
          search={{ redirect: href }}
          className={styles.secondary}
        >
          {t('auth.register.toLogin')}
        </Link>
      </div>
    </div>
  )
}
