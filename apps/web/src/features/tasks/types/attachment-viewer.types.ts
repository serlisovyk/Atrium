import type { TaskAttachment } from '@atrium/shared'

export interface TaskAttachmentViewerProps {
  picture: TaskAttachment
  position: number
  count: number
  onStep: (step: number) => void
  onClose: () => void
  onRefetch: () => Promise<unknown>
}

export interface TaskAttachmentPictureProps {
  url: string
  name: string
  onRefetch: () => Promise<unknown>
}

export interface PictureFailure {
  url: string
  isRefetching: boolean
}
