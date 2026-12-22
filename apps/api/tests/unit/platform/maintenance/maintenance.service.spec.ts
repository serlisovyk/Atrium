import { Logger } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { NotificationRemindersService } from '@modules/activity/notifications/reminders'
import { PasswordResetService } from '@modules/identity/password-reset'
import { SessionsService } from '@modules/identity/sessions'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import { MaintenanceService } from '@modules/platform/maintenance'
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

let service: MaintenanceService

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({
    providers: [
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

  service = moduleRef.get(MaintenanceService)
})

beforeEach(() => {
  sessions.removeExpired.mockResolvedValue(3)
  invites.removeExpired.mockResolvedValue(2)
  passwordReset.removeExpired.mockResolvedValue(1)
  timers.stopForgotten.mockResolvedValue(4)
  trash.purgeExpired.mockResolvedValue(6)
  uploads.removeAbandoned.mockResolvedValue(9)
  uploads.removeOrphaned.mockResolvedValue(5)
  uploads.removeDetached.mockResolvedValue(2)
  reminders.remindDueSoon.mockResolvedValue(7)
  reminders.remindOverdue.mockResolvedValue(8)
})

afterEach(() => vi.restoreAllMocks())

describe('MaintenanceService', () => {
  describe('cleanupExpired', () => {
    test('asks the owner of each kind of record to delete its expired rows and counts them', async () => {
      const report = await service.cleanupExpired()

      expect(sessions.removeExpired).toHaveBeenCalledTimes(1)
      expect(invites.removeExpired).toHaveBeenCalledTimes(1)
      expect(passwordReset.removeExpired).toHaveBeenCalledTimes(1)
      expect(report).toEqual({ refreshTokens: 3, invites: 2, passwordResetLinks: 1 })
    })

    test('writes one log line with the count of every table', async () => {
      const log = vi
        .spyOn(Logger.prototype, 'log')
        .mockImplementation(() => undefined)

      await service.cleanupExpired()

      expect(log).toHaveBeenCalledTimes(1)
      expect(log).toHaveBeenCalledWith(
        'Deleted expired records: refresh_tokens=3, invites=2, password_reset_links=1',
      )
    })
  })

  describe('stopForgottenTimers', () => {
    test('returns how many timers were stopped and logs it', async () => {
      const log = vi
        .spyOn(Logger.prototype, 'log')
        .mockImplementation(() => undefined)

      const count = await service.stopForgottenTimers()

      expect(count).toBe(4)
      expect(log).toHaveBeenCalledWith('Stopped forgotten timers: 4')
    })
  })

  describe('purgeTrash', () => {
    test('returns how many trashed tasks were deleted for good and logs one line with the total', async () => {
      const log = vi
        .spyOn(Logger.prototype, 'log')
        .mockImplementation(() => undefined)

      const count = await service.purgeTrash()

      expect(count).toBe(6)
      expect(trash.purgeExpired).toHaveBeenCalledTimes(1)
      expect(uploads.removeDetached).toHaveBeenCalled()
      expect(log).toHaveBeenCalledTimes(1)
      expect(log).toHaveBeenCalledWith('Purged trashed tasks: 6')
    })
  })

  describe('remindDeadlines', () => {
    test('sends both kinds of reminders for the current moment and logs one line with the counts', async () => {
      const log = vi
        .spyOn(Logger.prototype, 'log')
        .mockImplementation(() => undefined)

      const report = await service.remindDeadlines()

      expect(report).toEqual({ dueSoon: 7, overdue: 8 })
      expect(reminders.remindDueSoon).toHaveBeenCalledWith(expect.any(Date))
      expect(reminders.remindOverdue).toHaveBeenCalledWith(expect.any(Date))
      expect(log).toHaveBeenCalledTimes(1)
      expect(log).toHaveBeenCalledWith(
        'Sent deadline reminders: due_soon=7, overdue=8',
      )
    })
  })

  describe('runAll', () => {
    test('runs the cleanup, the stop of the forgotten timers, the purge of the trash, the removal of abandoned uploads and of orphaned files and the deadline reminders', async () => {
      vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)

      const report = await service.runAll()

      expect(report).toEqual({
        cleanup: { refreshTokens: 3, invites: 2, passwordResetLinks: 1 },
        stoppedTimers: 4,
        purgedTasks: 6,
        abandonedUploads: 9,
        orphanedFiles: 5,
        deadlineReminders: { dueSoon: 7, overdue: 8 },
      })
    })
  })
})
