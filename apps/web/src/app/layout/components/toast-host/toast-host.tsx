import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Toast } from '@atrium/ui'
import { useCloseToast, useToastMessage } from '@shared/toast'
import styles from './toast-host.module.css'

export function ToastHost() {
  const { t } = useTranslation()

  const message = useToastMessage()
  const closeToast = useCloseToast()

  const [shownMessage, setShownMessage] = useState(message)

  if (message !== null && message !== shownMessage) setShownMessage(message)

  if (shownMessage === null) return

  return (
    <div className={styles.host}>
      <Toast
        message={shownMessage}
        closeLabel={t('shell.close')}
        isOpen={message !== null}
        onClose={closeToast}
        onExited={() => setShownMessage(null)}
      />
    </div>
  )
}
