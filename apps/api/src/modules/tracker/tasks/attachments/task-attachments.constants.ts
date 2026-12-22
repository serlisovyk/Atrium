import { ATTACHMENT_FILE_SELECT } from '@modules/platform/files/attachments'

export const ATTACHMENT_NOT_FOUND_MESSAGE = 'Attachment not found'

export const ATTACHMENT_FORBIDDEN_MESSAGE =
  'The role of the caller may not remove this attachment'

export const ATTACHMENTS_LIMIT_MESSAGE = 'A task holds the most attachments already'

export const FILE_ATTACHED_MESSAGE = 'The file is attached already'

export const TASK_ATTACHMENT_SELECT = {
  id: true,
  taskId: true,
  fileId: true,
  createdById: true,
  createdAt: true,
  file: ATTACHMENT_FILE_SELECT,
} as const

export const TASK_ATTACHMENT_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const
