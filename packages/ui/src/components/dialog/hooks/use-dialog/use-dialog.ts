import { useEffect, useId, useRef } from 'react'

export function useDialog(isOpen: boolean) {
  const titleId = useId()

  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  const handleCloseClick = () => dialogRef.current?.close()

  return { titleId, dialogRef, handleCloseClick }
}
