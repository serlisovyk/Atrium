import { describe, expect, test } from 'vitest'
import { getJobTitleKey } from './get-job-title-key'

describe('getJobTitleKey', () => {
  test.each([
    ['cleanup-expired', 'admin.jobs.names.cleanupExpired'],
    ['stop-forgotten-timers', 'admin.jobs.names.stopForgottenTimers'],
    ['trash-purge', 'admin.jobs.names.trashPurge'],
    ['db-backup', 'admin.jobs.names.dbBackup'],
    ['deadline-reminders', 'admin.jobs.names.deadlineReminders'],
    ['remove-abandoned-uploads', 'admin.jobs.names.removeAbandonedUploads'],
    ['remove-orphaned-files', 'admin.jobs.names.removeOrphanedFiles'],
  ])('names the job %s', (name, key) => {
    expect(getJobTitleKey(name)).toBe(key)
  })

  test('has no name for an unknown job', () => {
    expect(getJobTitleKey('made-up')).toBeUndefined()
  })
})
