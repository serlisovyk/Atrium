import type { BanUserRequest } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'

export const BAN_FIELDS: readonly FormFieldConfig<BanUserRequest>[] = [
  {
    name: 'reason',
    type: 'text',
    label: 'admin.fields.reason',
  },
]

export const BAN_DEFAULT_VALUES = { reason: '' }

export const JOB_TITLE_KEYS = {
  'cleanup-expired': 'admin.jobs.names.cleanupExpired',
  'stop-forgotten-timers': 'admin.jobs.names.stopForgottenTimers',
  'trash-purge': 'admin.jobs.names.trashPurge',
  'deadline-reminders': 'admin.jobs.names.deadlineReminders',
  'remove-abandoned-uploads': 'admin.jobs.names.removeAbandonedUploads',
  'remove-orphaned-files': 'admin.jobs.names.removeOrphanedFiles',
  'db-backup': 'admin.jobs.names.dbBackup',
} as const

export const JOB_POLL_INTERVAL_MS = 2000

export const JOB_POLL_LIMIT_MS = 60_000

export const DAILY_PATTERN = /^(\d{1,2}) (\d{1,2}) \* \* \*$/

export const MAX_MINUTE = 59

export const MAX_HOUR = 23
