import { useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import styles from './login-notice.module.css'

export function LoginNotice() {
  const { t } = useTranslation()

  const { reset } = useSearch({ strict: false })

  if (!reset) return null

  return (
    <p role="status" className={styles.notice}>
      {t('auth.login.resetDone')}
    </p>
  )
}
