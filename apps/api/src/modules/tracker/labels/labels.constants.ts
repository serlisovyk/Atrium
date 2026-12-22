export const LABEL_NOT_FOUND_MESSAGE = 'Label not found'

export const LABEL_NAME_TAKEN_MESSAGE = 'A label with this name already exists'

export const LABELS_LIMIT_MESSAGE = 'The project has the most labels it can have'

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

export const LABEL_ID_SELECT = { id: true } as const

export const LABEL_NAME_KEY_SELECT = { id: true, nameKey: true } as const

export const LABEL_ORDER = [{ nameKey: 'asc' }, { id: 'asc' }] as const
