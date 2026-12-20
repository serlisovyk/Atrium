import { WORKSPACE_ROLE } from '@atrium/shared'
import { TASK_ACCESS_SELECT } from '../tasks.constants'

export const TASK_NOT_IN_TRASH_MESSAGE = 'The task is not in the trash'

export const PARENT_IN_TRASH_MESSAGE =
  'The parent of the subtask is in the trash: restore the parent first'

export const TASK_RESTORATION = {
  deletedAt: null,
  deletedById: null,
  deletedWithParent: false,
} as const

export const TASK_TRASH_PURGE_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
] as const

export const TRASHED_TASK_SELECT = {
  id: true,
  number: true,
  title: true,
  creatorId: true,
  deletedAt: true,
  deletedById: true,
  parent: { select: { number: true } },
} as const

export const TRASHED_ACCESS_SELECT = {
  ...TASK_ACCESS_SELECT,
  deletedAt: true,
  parent: { select: { deletedAt: true } },
} as const

export const TRASH_ORDER = [{ deletedAt: 'desc' }, { id: 'desc' }] as const
