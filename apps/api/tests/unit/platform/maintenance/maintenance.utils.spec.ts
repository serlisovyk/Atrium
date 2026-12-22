import { describe, expect, test } from 'vitest'
import { formatMaintenanceReport } from '@modules/platform/maintenance'

describe('formatMaintenanceReport', () => {
  test('lists the deleted rows of every table, the stopped timers, the purged tasks, the abandoned uploads, the orphaned files and the reminders, a line each', () => {
    const report = formatMaintenanceReport({
      cleanup: { refreshTokens: 5, invites: 0, passwordResetLinks: 2 },
      stoppedTimers: 1,
      purgedTasks: 3,
      abandonedUploads: 6,
      orphanedFiles: 8,
      deadlineReminders: { dueSoon: 4, overdue: 2 },
    })

    expect(report).toBe(
      [
        'Deleted expired records: refresh_tokens=5, invites=0, password_reset_links=2',
        'Stopped forgotten timers: 1',
        'Purged trashed tasks: 3',
        'Removed abandoned uploads: 6',
        'Removed files of deleted workspaces: 8',
        'Sent deadline reminders: due_soon=4, overdue=2',
      ].join('\n'),
    )
  })
})
