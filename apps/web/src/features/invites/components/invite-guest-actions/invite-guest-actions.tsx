import { useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ROUTES } from '@shared/config'
import { ButtonLink } from '@shared/components/button-link'
import styles from './invite-guest-actions.module.css'

export function InviteGuestActions() {
  const { t } = useTranslation()

  const href = useLocation({ select: (location) => location.href })

  return (
    <div className={styles.guest}>
      <p className={styles.hint}>{t('invite.guestHint')}</p>
      <div className={styles.actions}>
        <ButtonLink
          to={ROUTES.REGISTER}
          search={{ redirect: href }}
          variant="primary"
        >
          {t('auth.login.toRegister')}
        </ButtonLink>
        <ButtonLink to={ROUTES.LOGIN} search={{ redirect: href }}>
          {t('auth.register.toLogin')}
        </ButtonLink>
      </div>
    </div>
  )
}
