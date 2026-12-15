export const TIME_ENTRY_NOT_FOUND_MESSAGE = 'Time entry not found'

export const TIME_ENTRY_FORBIDDEN_MESSAGE =
  'The caller may not log time on this task or change this entry'

export const TASK_TIME_ENTRY_BUS_EVENT = {
  CREATED: 'time-entry.created',
  UPDATED: 'time-entry.updated',
  DELETED: 'time-entry.deleted',
} as const
