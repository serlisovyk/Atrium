const PROJECT_SELECT = {
  id: true,
  key: true,
  name: true,
  workspace: { select: { id: true, slug: true, name: true } },
} as const

export const SAVED_SELECT = {
  id: true,
  createdAt: true,
  task: {
    select: {
      id: true,
      number: true,
      title: true,
      project: { select: PROJECT_SELECT },
    },
  },
  project: { select: PROJECT_SELECT },
} as const

export const SAVED_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const

export const SAVED_TASK_NOT_FOUND_MESSAGE = 'Task not found'

export const SAVED_PROJECT_NOT_FOUND_MESSAGE = 'Project not found'
