import { Logger } from '@nestjs/common'
import { Queue } from 'bullmq'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import { NotificationsQueueService } from '@modules/activity/notifications/queue'
import { createStub } from '@tests/support/fakes/create-stub'

const add = vi.fn()

const warn = vi.fn()

function createService() {
  return new NotificationsQueueService(
    createStub<Queue>(Queue, {
      add,
      on: vi.fn(),
    }),
  )
}

const DATA = {
  taskId: 'task',
  actorId: 'actor',
  commentId: 'comment',
  mentionedIds: [],
}

beforeEach(() => {
  add.mockResolvedValue({})
  vi.spyOn(Logger.prototype, 'warn').mockImplementation(warn)
})

afterEach(() => vi.restoreAllMocks())

describe('NotificationsQueueService.enqueue', () => {
  test('adds the job under the name of its type with an id built from the event', () => {
    createService().enqueue(NOTIFICATION_TYPE.TASK_COMMENTED, DATA, [
      'comment',
      1765879200000,
    ])

    expect(add).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_TYPE.TASK_COMMENTED,
      DATA,
      { jobId: 'task_commented_comment_1765879200000' },
    )
  })

  test('gives the same event the same id, so the queue drops the repeat', () => {
    const service = createService()

    service.enqueue(NOTIFICATION_TYPE.TASK_COMMENTED, DATA, ['comment'])
    service.enqueue(NOTIFICATION_TYPE.TASK_COMMENTED, DATA, ['comment'])

    expect(add.mock.calls[0]?.[2]).toEqual(add.mock.calls[1]?.[2])
  })

  test('does not wait for the queue and logs a rejection as a warning', async () => {
    add.mockRejectedValue(new Error('Redis is down'))

    expect(() =>
      createService().enqueue(NOTIFICATION_TYPE.TASK_COMMENTED, DATA, ['comment']),
    ).not.toThrow()

    await vi.waitFor(() => {
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('Redis is down'))
    })
  })
})
