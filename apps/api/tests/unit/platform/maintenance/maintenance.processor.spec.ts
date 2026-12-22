import { Logger } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { NotificationRemindersService } from '@modules/activity/notifications/reminders'
import { PasswordResetService } from '@modules/identity/password-reset'
import { SessionsService } from '@modules/identity/sessions'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import { MaintenanceService } from '@modules/platform/maintenance'
import { MAINTENANCE_JOB } from '@modules/platform/maintenance/maintenance.constants'
import { MaintenanceProcessor } from '@modules/platform/maintenance/maintenance.processor'
import { TaskTimersService } from '@modules/tracker/task-timers'
import { TaskPurgeService } from '@modules/tracker/tasks/purge'
import { InvitesService } from '@modules/workspaces/invites'

const sessions = { removeExpired: vi.fn() }

const invites = { removeExpired: vi.fn() }

const passwordReset = { removeExpired: vi.fn() }

const timers = { stopForgotten: vi.fn() }

const trash = { purgeExpired: vi.fn() }

const uploads = {
  removeAbandoned: vi.fn(),
  removeOrphaned: vi.fn(),
  removeDetached: vi.fn(),
}

const reminders = { remindDueSoon: vi.fn(), remindOverdue: vi.fn() }

let processor: MaintenanceProcessor

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      MaintenanceProcessor,
      MaintenanceService,
      { provide: SessionsService, useValue: sessions },
      { provide: InvitesService, useValue: invites },
      { provide: PasswordResetService, useValue: passwordReset },
      { provide: TaskTimersService, useValue: timers },
      { provide: TaskPurgeService, useValue: trash },
      { provide: NotificationRemindersService, useValue: reminders },
      { provide: FileCleanupService, useValue: uploads },
    ],
  }).compile()

  processor = moduleRef.get(MaintenanceProcessor)
})

beforeEach(() => {
  sessions.removeExpired.mockResolvedValue(0)
  invites.removeExpired.mockResolvedValue(0)
  passwordReset.removeExpired.mockResolvedValue(0)
  timers.stopForgotten.mockResolvedValue(0)
  trash.purgeExpired.mockResolvedValue(0)
  uploads.removeAbandoned.mockResolvedValue(0)
  uploads.removeOrphaned.mockResolvedValue(0)
  uploads.removeDetached.mockResolvedValue(0)
  reminders.remindDueSoon.mockResolvedValue(0)
  reminders.remindOverdue.mockResolvedValue(0)
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)
})

afterEach(() => vi.restoreAllMocks())

function toJob(name: string) {
  return { name, id: '7', attemptsMade: 1, opts: { attempts: 3 } }
}

describe('MaintenanceProcessor', () => {
  test('runs every cleanup for the cleanup-expired job and no timer stop', async () => {
    await processor.process(toJob(MAINTENANCE_JOB.CLEANUP_EXPIRED))

    expect(sessions.removeExpired).toHaveBeenCalledTimes(1)
    expect(invites.removeExpired).toHaveBeenCalledTimes(1)
    expect(passwordReset.removeExpired).toHaveBeenCalledTimes(1)
    expect(timers.stopForgotten).not.toHaveBeenCalled()
  })

  test('returns the counts of the cleanup-expired job with a summary', async () => {
    sessions.removeExpired.mockResolvedValue(5)
    passwordReset.removeExpired.mockResolvedValue(2)

    const result = await processor.process(toJob(MAINTENANCE_JOB.CLEANUP_EXPIRED))

    expect(result).toEqual({
      summary:
        'Deleted expired records: refresh_tokens=5, invites=0, password_reset_links=2',
      counts: { refreshTokens: 5, invites: 0, passwordResetLinks: 2 },
    })
  })

  test('returns the count of the stop-forgotten-timers job with a summary', async () => {
    timers.stopForgotten.mockResolvedValue(3)

    const result = await processor.process(
      toJob(MAINTENANCE_JOB.STOP_FORGOTTEN_TIMERS),
    )

    expect(result).toEqual({
      summary: 'Stopped forgotten timers: 3',
      counts: { timers: 3 },
    })
  })

  test('returns the count of the trash-purge job with a summary', async () => {
    trash.purgeExpired.mockResolvedValue(4)

    const result = await processor.process(toJob(MAINTENANCE_JOB.TRASH_PURGE))

    expect(result).toEqual({
      summary: 'Purged trashed tasks: 4',
      counts: { tasks: 4 },
    })
  })

  test('stops the forgotten timers for the stop-forgotten-timers job and cleans nothing', async () => {
    await processor.process(toJob(MAINTENANCE_JOB.STOP_FORGOTTEN_TIMERS))

    expect(timers.stopForgotten).toHaveBeenCalledTimes(1)
    expect(sessions.removeExpired).not.toHaveBeenCalled()
  })

  test('purges the trash for the trash-purge job and nothing else', async () => {
    await processor.process(toJob(MAINTENANCE_JOB.TRASH_PURGE))

    expect(trash.purgeExpired).toHaveBeenCalledTimes(1)
    expect(sessions.removeExpired).not.toHaveBeenCalled()
    expect(timers.stopForgotten).not.toHaveBeenCalled()
  })

  test('fails a job it does not know, so BullMQ retries and logs it', async () => {
    await expect(processor.process(toJob('unknown'))).rejects.toThrow(
      'Unknown maintenance job: unknown',
    )
  })

  test('removes the abandoned uploads for their job and returns the count', async () => {
    uploads.removeAbandoned.mockResolvedValue(9)

    const result = await processor.process(
      toJob(MAINTENANCE_JOB.REMOVE_ABANDONED_UPLOADS),
    )

    expect(uploads.removeAbandoned).toHaveBeenCalledExactlyOnceWith(expect.any(Date))
    expect(result).toEqual({
      summary: 'Removed abandoned uploads: 9',
      counts: { files: 9 },
    })
  })

  test('removes the orphaned files for their job and returns the count', async () => {
    uploads.removeOrphaned.mockResolvedValue(5)

    const result = await processor.process(
      toJob(MAINTENANCE_JOB.REMOVE_ORPHANED_FILES),
    )

    expect(uploads.removeOrphaned).toHaveBeenCalledExactlyOnceWith(expect.any(Date))
    expect(result).toEqual({
      summary: 'Removed files that nothing uses: 5',
      counts: { files: 5 },
    })
  })

  test('sends the reminders for the deadline-reminders job and returns both counts', async () => {
    reminders.remindDueSoon.mockResolvedValue(2)
    reminders.remindOverdue.mockResolvedValue(1)

    const result = await processor.process(toJob(MAINTENANCE_JOB.DEADLINE_REMINDERS))

    expect(result).toEqual({
      summary: 'Sent deadline reminders: due_soon=2, overdue=1',
      counts: { dueSoon: 2, overdue: 1 },
    })
    expect(sessions.removeExpired).not.toHaveBeenCalled()
  })

  test('logs a failed job with its name, the attempt and the error', () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    processor.onFailed(
      toJob(MAINTENANCE_JOB.CLEANUP_EXPIRED),
      new Error('connection lost'),
    )

    expect(error).toHaveBeenCalledWith(
      'Job cleanup-expired (7) failed on attempt 1 of 3: connection lost',
    )
  })

  test('logs a failure that has no job', () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    processor.onFailed(undefined, new Error('stalled'))

    expect(error).toHaveBeenCalledWith('A job failed: stalled')
  })

  test('names an error that has no message', () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined)

    processor.onError(new AggregateError([]))

    expect(warn).toHaveBeenCalledWith('Queue worker error: AggregateError')
  })

  test('logs a connection error of the worker', () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined)

    processor.onError(new Error('ECONNREFUSED'))

    expect(warn).toHaveBeenCalledWith('Queue worker error: ECONNREFUSED')
  })
})
