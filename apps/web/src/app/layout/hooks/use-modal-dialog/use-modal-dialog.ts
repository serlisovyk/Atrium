import { useEffect, useRef, useState } from 'react'
import { OPEN_DIALOG_SELECTOR } from '../../constants'

export function useModalDialog() {
  const openedDialogsRef = useRef<HTMLDialogElement[]>([])

  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null)

  useEffect(() => {
    const openedDialogs = openedDialogsRef.current

    const update = () => {
      const openDialogs =
        document.querySelectorAll<HTMLDialogElement>(OPEN_DIALOG_SELECTOR)

      const nextDialogs = [
        ...openedDialogs.filter(
          (openedDialog) =>
            openedDialog.isConnected && openedDialog.matches(OPEN_DIALOG_SELECTOR),
        ),
        ...Array.from(openDialogs).filter(
          (openDialog) => !openedDialogs.includes(openDialog),
        ),
      ]

      openedDialogs.splice(0, openedDialogs.length, ...nextDialogs)
      setDialog(nextDialogs.at(-1) ?? null)
    }

    const observer = new MutationObserver(update)

    update()
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    })

    return () => observer.disconnect()
  }, [])

  return dialog
}
