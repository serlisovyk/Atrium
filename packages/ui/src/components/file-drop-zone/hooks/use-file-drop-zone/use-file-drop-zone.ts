import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import type {
  FileDropZoneControls,
  FileDropZoneRejection,
  UseFileDropZoneOptions,
} from '../../../../types'
import { isFileAccepted } from '../../utils'

export function useFileDropZone(
  options: UseFileDropZoneOptions,
): FileDropZoneControls {
  const { accept, maxSize, onFile, isLocked } = options

  const inputRef = useRef<HTMLInputElement>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [rejection, setRejection] = useState<FileDropZoneRejection>()

  function receive(file: File | undefined) {
    if (!file) return

    if (!isFileAccepted(file, accept)) {
      setRejection('wrongType')
      return
    }

    if (file.size > maxSize) {
      setRejection('tooLarge')
      return
    }

    setRejection(undefined)
    onFile(file)
  }

  function openPicker() {
    if (!isLocked) inputRef.current?.click()
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    receive(event.target.files?.[0])
    event.target.value = ''
  }

  function onDragOver(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    if (!isLocked) setIsDragging(true)
  }

  function onDragLeave() {
    setIsDragging(false)
  }

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault()
    setIsDragging(false)
    if (!isLocked) receive(event.dataTransfer.files[0])
  }

  return {
    inputRef,
    isDragging,
    rejection,
    openPicker,
    onInputChange,
    onDragOver,
    onDragLeave,
    onDrop,
  }
}
