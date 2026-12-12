import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Toast } from '@atrium/ui'
import { useCloseToast, useToastLink, useToastMessage } from '@shared/toast'
import { ToastLink } from '../toast-link'
import styles from './toast-host.module.css'

export function ToastHost() {
  const { t } = useTranslation()

  const message = useToastMessage()
  const link = useToastLink()
  const closeToast = useCloseToast()

  const [shown, setShown] = useState({ message, link })

  if (message !== null && (message !== shown.message || link !== shown.link)) {
    setShown({ message, link })
  }

  if (shown.message === null) return

  return (
    <div className={styles.host}>
      <Toast
        message={shown.message}
        closeLabel={t('shell.close')}
        action={shown.link && <ToastLink link={shown.link} />}
        isOpen={message !== null}
        onClose={closeToast}
        onExited={() => setShown({ message: null, link: null })}
      />
    </div>
  )
}
