export const GUEST_NOT_IN_PROJECT_MESSAGE = 'The guest is not in the project'

export const GUEST_ALREADY_IN_PROJECT_MESSAGE = 'The guest is already in the project'

export const NOT_A_GUEST_MESSAGE =
  'Only a guest of the workspace can be added to a project'

export const PROJECT_GUEST_SELECT = {
  createdAt: true,
  membership: {
    select: { user: { select: { id: true, name: true, email: true } } },
  },
} as const

export const PROJECT_GUEST_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const

export const PROJECT_GUEST_BUS_EVENT = {
  ADDED: 'project.guest-added',
  REMOVED: 'project.guest-removed',
} as const
