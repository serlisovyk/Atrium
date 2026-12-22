import {
  type TaskAttachment,
  type TaskFeedUser,
  type WorkspaceRole,
} from '@atrium/shared'
import type { AttachmentUrls } from '@modules/platform/files/attachments'
import { NON_GUEST_ROLES } from '@modules/workspaces/access'
import type { TaskAttachmentRow } from './task-attachments.types'

export function toTaskAttachment(
  row: TaskAttachmentRow,
  urls: AttachmentUrls,
  createdBy: TaskFeedUser | null,
): TaskAttachment {
  const { id, createdAt, file } = row

  const { name, mime, size } = file

  return {
    id,
    name,
    mime,
    size,
    createdBy,
    createdAt: createdAt.toISOString(),
    ...urls,
  }
}

export function canRemoveTaskAttachment(
  role: WorkspaceRole,
  userId: string,
  { createdById }: Pick<TaskAttachmentRow, 'createdById'>,
): boolean {
  return (
    createdById === userId || NON_GUEST_ROLES.some((allowed) => allowed === role)
  )
}
