import { AVATAR_FILE_SELECT } from '@modules/platform/files/avatars'

export const GUEST_NOT_IN_PROJECT_MESSAGE = 'The guest is not in the project'

export const GUEST_ALREADY_IN_PROJECT_MESSAGE = 'The guest is already in the project'

export const NOT_A_GUEST_MESSAGE =
  'Only a guest of the workspace can be added to a project'

export const PROJECT_GUESTS_LIMIT_MESSAGE =
  'The project has the most guests it can have'

export const PROJECT_GUEST_SELECT = {
  createdAt: true,
  membership: {
    select: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarFile: AVATAR_FILE_SELECT,
        },
      },
    },
  },
} as const

export const PROJECT_GUEST_ORDER = [{ createdAt: 'asc' }, { id: 'asc' }] as const
