import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Toast } from '@atrium/ui'
import { useCloseToast, useToastLink, useToastMessage } from '@shared/toast'
import { useModalDialog } from '../../hooks'
import { ToastLink } from '../toast-link'
import styles from './toast-host.module.css'

export function ToastHost() {
  const { t } = useTranslation()

  const message = useToastMessage()
  const link = useToastLink()
  const closeToast = useCloseToast()
  const dialog = useModalDialog()

  const hostRef = useRef<HTMLDivElement>(null)

  const [shown, setShown] = useState({ message, link })

  if (message !== null && (message !== shown.message || link !== shown.link)) {
    setShown({ message, link })
  }

  useEffect(() => {
    const host = hostRef.current

    if (!host || message === null) return

    host.hidePopover()
    host.showPopover()
  }, [message, link, dialog])

  if (shown.message === null) return

  const host = (
    <div ref={hostRef} popover="manual" className={styles.host}>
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

  return dialog ? createPortal(host, dialog) : host
}
