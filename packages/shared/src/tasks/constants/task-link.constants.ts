export const TASK_LINK_TYPE = {
  BLOCKS: 'blocks',
  RELATES: 'relates',
  DUPLICATES: 'duplicates',
} as const

export const TASK_LINK_GROUP = {
  BLOCKS: 'blocks',
  BLOCKED_BY: 'blockedBy',
  RELATES: 'relates',
  DUPLICATES: 'duplicates',
  DUPLICATED_BY: 'duplicatedBy',
} as const

export const TASK_LINKS_MAX = 100

export const TASK_KEY_SEPARATOR = '-'

export const TASK_KEY_PATTERN = /^[A-Z]{2,5}-[1-9]\d*$/
