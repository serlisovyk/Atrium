import type { ChangeEvent, DragEvent, RefObject } from 'react'
import type {
  FileDropZoneProps,
  FileDropZoneRejection,
} from './file-drop-zone.types'

export interface UseFileDropZoneOptions extends Pick<
  FileDropZoneProps,
  'accept' | 'maxSize' | 'onFile'
> {
  isLocked: boolean
}

export interface FileDropZoneControls {
  inputRef: RefObject<HTMLInputElement | null>
  isDragging: boolean
  rejection: FileDropZoneRejection | undefined
  openPicker: () => void
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void
  onDragOver: (event: DragEvent<HTMLElement>) => void
  onDragLeave: () => void
  onDrop: (event: DragEvent<HTMLElement>) => void
}
