import type { Task, TaskAttachment } from '@atrium/shared'

export interface TaskAttachmentsProps {
  task: Task
  projectKey: string
  isArchived: boolean
}

export interface TaskAttachmentItemProps {
  attachment: TaskAttachment
  task: Task
  projectKey: string
  canRemove: boolean
  onRemoved: () => void
  onOpen: (id: string) => void
  onBrokenLink: () => void
}

export interface TaskAttachmentAddProps {
  onFiles: (files: File[]) => void
}

export interface AttachmentPreviewProps {
  attachment: TaskAttachment
  onOpen: (id: string) => void
  onBrokenLink: () => void
}
