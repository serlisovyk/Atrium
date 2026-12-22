import type { TaskAttachment } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type { TASK_ATTACHMENT_SELECT } from './task-attachments.constants'

export type TaskAttachmentRow = Prisma.TaskAttachmentGetPayload<
  SelectQuery<typeof TASK_ATTACHMENT_SELECT>
>

export interface NewTaskAttachment {
  taskId: string
  fileId: string
  createdById: string
}

export interface TaskAttachmentAddedPayload {
  projectId: string
  taskId: string
  attachment: TaskAttachment
}

export interface TaskAttachmentRemovedPayload {
  projectId: string
  taskId: string
  attachmentId: string
}
