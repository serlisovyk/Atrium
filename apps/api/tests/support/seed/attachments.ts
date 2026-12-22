import type { File, TaskAttachment } from '@common/prisma/generated/client'
import { addFile } from './files'
import { addTaskAttachment } from './tasks'

export function addUploadedFile(
  workspaceId: string,
  uploadedById: string,
  changes: Partial<File> = {},
) {
  const key = `workspaces/${workspaceId}/${crypto.randomUUID()}`

  return addFile({
    workspaceId,
    uploadedById,
    status: 'ready',
    key,
    name: 'план.pdf',
    mime: 'application/pdf',
    size: 2048,
    ...changes,
  })
}

export function addAttachedFile(
  workspaceId: string,
  taskId: string,
  userId: string,
  changes: Partial<File> = {},
  attachmentChanges: Partial<TaskAttachment> = {},
) {
  const file = addUploadedFile(workspaceId, userId, {
    attachedAt: new Date(),
    ...changes,
  })

  const attachment = addTaskAttachment(taskId, userId, {
    fileId: file.id,
    ...attachmentChanges,
  })

  return { file, attachment }
}
