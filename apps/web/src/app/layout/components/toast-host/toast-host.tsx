import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Toast } from '@atrium/ui'
import {
  useCloseToast,
  useToastAction,
  useToastLink,
  useToastMessage,
} from '@shared/toast'
import { useModalDialog } from '../../hooks'
import { ToastAction } from '../toast-action'
import { ToastLink } from '../toast-link'
import styles from './toast-host.module.css'

export function ToastHost() {
  const { t } = useTranslation()

  const message = useToastMessage()
  const link = useToastLink()
  const action = useToastAction()
  const closeToast = useCloseToast()
  const dialog = useModalDialog()

  const hostRef = useRef<HTMLDivElement>(null)

  const [shown, setShown] = useState({ message, link, action })

  const isChanged =
    message !== shown.message || link !== shown.link || action !== shown.action

  if (message !== null && isChanged) {
    setShown({ message, link, action })
  }

  useEffect(() => {
    const host = hostRef.current

    if (!host || message === null) return

    host.hidePopover()
    host.showPopover()
  }, [message, link, action, dialog])

  if (shown.message === null) return

  const host = (
    <div ref={hostRef} popover="manual" className={styles.host}>
      <Toast
        message={shown.message}
        closeLabel={t('shell.close')}
        action={
          <>
            {shown.link && <ToastLink link={shown.link} />}
            {shown.action && <ToastAction action={shown.action} />}
          </>
        }
        duration={shown.action?.duration}
        isOpen={message !== null}
        onClose={closeToast}
        onExited={() => setShown({ message: null, link: null, action: null })}
      />
    </div>
  )

  return dialog ? createPortal(host, dialog) : host
}
