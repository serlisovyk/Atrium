import { useEffect, useId, useRef } from 'react'
import { AUTOFOCUS_SELECTOR, FOCUSABLE_SELECTOR } from '../../constants'

export function useDialog(isOpen: boolean) {
  const titleId = useId()

  const dialogRef = useRef<HTMLDialogElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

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

  return { titleId, dialogRef, bodyRef, handleCloseClick }
}
