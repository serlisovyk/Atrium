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

export const SAVED_TASK_REF_SELECT = { taskId: true } as const

export const SAVED_PROJECT_REF_SELECT = { projectId: true } as const

export const TASK_PROJECT_REF_SELECT = { projectId: true } as const

export const SAVED_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const
