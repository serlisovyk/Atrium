import { describe, expect, test } from 'vitest'
import { formatMaintenanceReport } from '@modules/maintenance'

describe('formatMaintenanceReport', () => {
  test('lists the deleted rows of every table and the stopped timers, a line each', () => {
    const report = formatMaintenanceReport({
      cleanup: { refreshTokens: 5, invites: 0, passwordResetLinks: 2 },
      stoppedTimers: 1,
    })

    expect(report).toBe(
      [
        'Deleted expired records: refresh_tokens=5, invites=0, password_reset_links=2',
        'Stopped forgotten timers: 1',
      ].join('\n'),
    )
  })
})
