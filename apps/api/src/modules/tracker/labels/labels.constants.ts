import { WORKSPACE_ROLE } from '@atrium/shared'

export const LABEL_NOT_FOUND_MESSAGE = 'Label not found'

export const LABEL_NAME_TAKEN_MESSAGE = 'A label with this name already exists'

export const LABEL_EDITOR_ROLES = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
] as const

export const LABEL_ORDER = [{ nameKey: 'asc' }, { id: 'asc' }] as const

export const LABEL_SELECT = {
  id: true,
  name: true,
  color: true,
} as const

export const LABEL_SEED_SELECT = {
  name: true,
  nameKey: true,
  color: true,
} as const

export const LABEL_BUS_EVENT = {
  CREATED: 'label.created',
  UPDATED: 'label.updated',
  DELETED: 'label.deleted',
} as const
