import {
  useEffect,
  useId,
  useRef,
  useState,
  type SyntheticEvent,
  type TransitionEvent,
} from 'react'
import { hasTransition } from '@ui/utils/has-transition'
import { AUTOFOCUS_SELECTOR, FOCUSABLE_SELECTOR } from '../../constants'

export function useDialog(isOpen: boolean, onClose: () => void) {
  const titleId = useId()

  const dialogRef = useRef<HTMLDialogElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<Element | null>(null)

  const [isBodyShown, setIsBodyShown] = useState(isOpen)

  if (isOpen && !isBodyShown) setIsBodyShown(true)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (!isOpen) {
      if (dialog.open) dialog.close()

      return
    }

    if (!dialog.open) {
      openerRef.current = document.activeElement

      dialog.showModal()

      const target =
        bodyRef.current?.querySelector<HTMLElement>(AUTOFOCUS_SELECTOR) ??
        bodyRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ??
        dialog

      target.focus()
    }

    return () => {
      const opener = openerRef.current

      if (dialog.open && opener instanceof HTMLElement && opener.isConnected) {
        opener.focus()
      }
    }
  }, [isOpen])

  const handleCloseClick = () => dialogRef.current?.close()

  const handleClose = (event: SyntheticEvent<HTMLDialogElement>) => {
    if (event.target !== event.currentTarget) return

    const dialog = dialogRef.current

    if (dialog && !hasTransition(dialog)) setIsBodyShown(false)

    onClose()
  }

  const handleTransitionEnd = (event: TransitionEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget && !event.currentTarget.open) {
      setIsBodyShown(false)
    }
  }

  return {
    titleId,
    dialogRef,
    bodyRef,
    isBodyShown,
    handleCloseClick,
    handleClose,
    handleTransitionEnd,
  }
}
