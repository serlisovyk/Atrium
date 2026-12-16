import type { AdminJob } from '@atrium/shared'

export const CLEANUP_JOB: AdminJob = {
  queue: 'maintenance',
  name: 'cleanup-expired',
  pattern: '0 3 * * *',
  nextRunAt: '2026-12-17T03:00:00.000Z',
  lastRun: {
    finishedAt: '2026-12-16T03:00:02.000Z',
    durationMs: 1250,
    result: {
      summary: 'Deleted 4 tokens, 2 invites, 1 reset link',
      counts: { refreshTokens: 4, invites: 2, passwordResets: 1 },
    },
  },
  lastError: null,
}

export const TIMERS_JOB: AdminJob = {
  queue: 'maintenance',
  name: 'stop-forgotten-timers',
  pattern: '0 3 * * *',
  nextRunAt: '2026-12-17T03:00:00.000Z',
  lastRun: null,
  lastError: {
    failedAt: '2026-12-16T03:00:05.000Z',
    message: 'Connection terminated unexpectedly',
  },
}

export const ADMIN_JOBS: readonly AdminJob[] = [CLEANUP_JOB, TIMERS_JOB]

export const CLEANUP_RERUN: NonNullable<AdminJob['lastRun']> = {
  finishedAt: '2026-12-16T12:30:00.000Z',
  durationMs: 80,
  result: { summary: 'Nothing to delete', counts: {} },
}
