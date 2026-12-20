export const MAINTENANCE_QUEUE = 'maintenance'

export const MAINTENANCE_JOB = {
  CLEANUP_EXPIRED: 'cleanup-expired',
  STOP_FORGOTTEN_TIMERS: 'stop-forgotten-timers',
  TRASH_PURGE: 'trash-purge',
} as const

export const UNKNOWN_MAINTENANCE_JOB_MESSAGE = 'Unknown maintenance job'

export const NIGHTLY_PATTERN = '0 3 * * *'

export const SCHEDULE_TIMEZONE = 'UTC'
