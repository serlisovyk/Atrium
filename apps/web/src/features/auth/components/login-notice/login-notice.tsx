import { useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import styles from './login-notice.module.css'

export function LoginNotice() {
  const { t } = useTranslation()

  const { reset, deleted } = useSearch({ strict: false })

  if (!reset && !deleted) return null

  const notice = deleted ? t('auth.login.accountDeleted') : t('auth.login.resetDone')

  return (
    <p role="status" className={styles.notice}>
      {notice}
    </p>
  )
}
