const LINKED_TASK_SELECT = {
  number: true,
  title: true,
  projectId: true,
  project: { select: { key: true } },
  status: { select: { category: true } },
} as const

export const TASK_LINK_NOT_FOUND_MESSAGE = 'Link not found'

export const TASK_LINK_EXISTS_MESSAGE = 'These tasks are already linked this way'

export const TASK_LINKS_LIMIT_MESSAGE = 'A task holds the most links already'

export const TASK_LINK_CYCLE_MESSAGE =
  'The link would make the tasks block each other in a circle'

export const TASK_LINK_SELECT = {
  id: true,
  type: true,
  fromTaskId: true,
  toTaskId: true,
} as const

export const TASK_LINK_VIEW_SELECT = {
  ...TASK_LINK_SELECT,
  from: { select: LINKED_TASK_SELECT },
  to: { select: LINKED_TASK_SELECT },
} as const

export const TASK_LINK_TARGET_SELECT = { toTaskId: true } as const

export const TASK_LINK_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const
