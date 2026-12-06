import { useTranslation } from 'react-i18next'
import { Toast } from '@atrium/ui'
import { useCloseToast, useToastMessage } from '@shared/toast'
import styles from './toast-host.module.css'

export function ToastHost() {
  const { t } = useTranslation()

  const message = useToastMessage()
  const closeToast = useCloseToast()

  if (message === null) return

  return (
    <div className={styles.host}>
      <Toast message={message} closeLabel={t('shell.close')} onClose={closeToast} />
    </div>
  )
}
