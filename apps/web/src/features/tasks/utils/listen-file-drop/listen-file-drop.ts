import { isPictureFile } from '@shared/utils/is-picture-file'
import type { FileDropHandlers } from '../../types'

const FILES_TYPE = 'Files'

function getDialogOf(target: EventTarget | null) {
  if (target instanceof Element) return target.closest('dialog')

  if (target instanceof Node) return target.parentElement?.closest('dialog')

  return null
}

export function listenFileDrop(
  dialog: HTMLDialogElement,
  { canDrop, onDraggingChange, onFiles }: FileDropHandlers,
) {
  const controller = new AbortController()
  const { signal } = controller

  let isElementDragged = false

  const isFileDrag = (event: DragEvent) => {
    return !isElementDragged && event.dataTransfer?.types.includes(FILES_TYPE)
  }

  const isAccepted = (event: DragEvent) => {
    return canDrop() && getDialogOf(event.target) === dialog
  }

  const handleOver = (event: DragEvent) => {
    if (!isFileDrag(event) || !event.dataTransfer) return

    if (event.defaultPrevented) {
      onDraggingChange(false)

      return
    }

    event.preventDefault()

    const accepted = isAccepted(event)

    event.dataTransfer.dropEffect = accepted ? 'copy' : 'none'
    onDraggingChange(accepted)
  }

  const handleLeave = ({ relatedTarget }: DragEvent) => {
    const isStillInside =
      relatedTarget instanceof Node && dialog.contains(relatedTarget)

    if (!isStillInside) onDraggingChange(false)
  }

  const handleDrop = (event: DragEvent) => {
    if (!isFileDrag(event)) return

    const isClaimed = event.defaultPrevented

    event.preventDefault()
    onDraggingChange(false)

    if (!isAccepted(event)) return

    const files = [...(event.dataTransfer?.files ?? [])]
    const rest = isClaimed ? files.filter((file) => !isPictureFile(file)) : files

    if (rest.length > 0) onFiles(rest)
  }

  const handleElementDragStart = () => {
    isElementDragged = true
  }

  const handleElementDragEnd = () => {
    isElementDragged = false
  }

  dialog.addEventListener('dragenter', handleOver, { signal })
  dialog.addEventListener('dragover', handleOver, { signal })
  dialog.addEventListener('dragleave', handleLeave, { signal })
  dialog.addEventListener('drop', handleDrop, { signal })
  dialog.addEventListener('dragstart', handleElementDragStart, { signal })
  dialog.addEventListener('dragend', handleElementDragEnd, { signal })

  return () => controller.abort()
}
