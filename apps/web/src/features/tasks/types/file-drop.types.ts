import type { RefObject } from 'react'

export interface FileDropHandlers {
  canDrop: () => boolean
  onDraggingChange: (isDragging: boolean) => void
  onFiles: (files: File[]) => void
}

export interface UseFileDropProps {
  anchorRef: RefObject<HTMLElement | null>
  isEnabled: boolean
  onFiles: (files: File[]) => void
}
