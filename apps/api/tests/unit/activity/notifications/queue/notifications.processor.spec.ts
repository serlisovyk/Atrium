import { Logger } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import {
  NotificationsProcessor,
  NotificationsDispatchService,
} from '@modules/activity/notifications/queue'
import { createStub } from '@tests/support/fakes/create-stub'

const dispatch = {
  notifyTaskAssigned: vi.fn(),
  notifyTaskStatusChanged: vi.fn(),
  notifyTaskCommented: vi.fn(),
  notifyCommentMention: vi.fn(),
  notifyProjectGuestAdded: vi.fn(),
  notifyInviteAccepted: vi.fn(),
}

interface LooseProcessor {
  process(job: { name: string; data: object }): Promise<void>
}

function processLoosely(job: { name: string; data: object }) {
  const processor: LooseProcessor = createProcessor()

  return processor.process(job)
}

function createProcessor() {
  return new NotificationsProcessor(
    createStub(NotificationsDispatchService, dispatch),
  )
}

beforeEach(() => {
  Object.values(dispatch).forEach((method) => method.mockResolvedValue(undefined))
})

afterEach(() => vi.restoreAllMocks())

describe('NotificationsProcessor', () => {
  test.each([
    [NOTIFICATION_TYPE.TASK_ASSIGNED, 'notifyTaskAssigned', { taskId: 't' }],
    [
      NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      'notifyTaskStatusChanged',
      { taskId: 't' },
    ],
    [NOTIFICATION_TYPE.TASK_COMMENTED, 'notifyTaskCommented', { taskId: 't' }],
    [NOTIFICATION_TYPE.COMMENT_MENTION, 'notifyCommentMention', { taskId: 't' }],
    [
      NOTIFICATION_TYPE.PROJECT_GUEST_ADDED,
      'notifyProjectGuestAdded',
      { userId: 'u' },
    ],
    [
      NOTIFICATION_TYPE.INVITE_ACCEPTED,
      'notifyInviteAccepted',
      { role: WORKSPACE_ROLE.MEMBER },
    ],
  ] as const)(
    'runs a %s job through %s with its data',
    async (name, method, data) => {
      await processLoosely({ name, data })

      expect(dispatch[method]).toHaveBeenCalledExactlyOnceWith(data)
      expect(
        Object.values(dispatch).reduce(
          (sum, mock) => sum + mock.mock.calls.length,
          0,
        ),
      ).toBe(1)
    },
  )

  test('rejects a job it does not know, so it is tried again and then kept as failed', async () => {
    await expect(processLoosely({ name: 'mention', data: {} })).rejects.toThrow(
      'Unknown notify job: mention',
    )
  })

  test('logs a failed attempt with the job, the attempt and the reason', () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)

    createProcessor().onFailed(
      {
        name: 'task_commented',
        id: 'job-7',
        attemptsMade: 2,
        opts: { attempts: 3 },
      },
      new Error('boom'),
    )

    expect(error).toHaveBeenCalledWith(
      'Job task_commented (job-7) failed on attempt 2 of 3: boom',
    )
  })
})
