import { useEffect, useId, useRef, useState, type TransitionEvent } from 'react'
import { hasTransition } from '@ui/utils/has-transition'
import { AUTOFOCUS_SELECTOR, FOCUSABLE_SELECTOR } from '../../constants'

export function useDialog(isOpen: boolean, onClose: () => void) {
  const titleId = useId()

  const dialogRef = useRef<HTMLDialogElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

  const [isBodyShown, setIsBodyShown] = useState(isOpen)

  if (isOpen && !isBodyShown) setIsBodyShown(true)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (!isOpen && dialog.open) {
      dialog.close()
    }

    if (!isOpen || dialog.open) return

    dialog.showModal()

    const target =
      bodyRef.current?.querySelector<HTMLElement>(AUTOFOCUS_SELECTOR) ??
      bodyRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ??
      dialog

    target.focus()
  }, [isOpen])

  const handleCloseClick = () => dialogRef.current?.close()

  const handleClose = () => {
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
