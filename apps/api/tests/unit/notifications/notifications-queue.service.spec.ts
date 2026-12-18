import { Logger } from '@nestjs/common'
import type { Queue } from 'bullmq'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import { NotificationsQueueService } from '@modules/notifications'

const add = vi.fn()

const getJobCounts = vi.fn()

const warn = vi.fn()

function createService() {
  return new NotificationsQueueService({
    add,
    getJobCounts,
    on: vi.fn(),
  } as unknown as Queue)
}

const DATA = {
  taskId: 'task',
  actorId: 'actor',
  commentId: 'comment',
  mentionedIds: [],
}

beforeEach(() => {
  add.mockResolvedValue({})
  getJobCounts.mockResolvedValue({ waiting: 0, active: 0, delayed: 0 })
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

describe('NotificationsQueueService.whenIdle', () => {
  test('resolves at once when nothing is waiting, active or delayed', async () => {
    await createService().whenIdle()

    expect(getJobCounts).toHaveBeenCalledWith('waiting', 'active', 'delayed')
  })

  test('waits for the jobs that were added, then for the queue to empty', async () => {
    let isAdded = false

    add.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
      isAdded = true
    })
    getJobCounts.mockImplementation(() =>
      Promise.resolve({ waiting: isAdded ? 0 : 1, active: 0, delayed: 0 }),
    )

    const service = createService()

    service.enqueue(NOTIFICATION_TYPE.TASK_COMMENTED, DATA, ['comment'])

    await service.whenIdle()

    expect(isAdded).toBe(true)
  })

  test('polls until the counts reach zero', async () => {
    getJobCounts
      .mockResolvedValueOnce({ waiting: 2, active: 0, delayed: 0 })
      .mockResolvedValueOnce({ waiting: 0, active: 1, delayed: 0 })

    await createService().whenIdle()

    expect(getJobCounts).toHaveBeenCalledTimes(3)
  })

  test('gives up with an error when the queue stays busy', async () => {
    getJobCounts.mockResolvedValue({ waiting: 1, active: 0, delayed: 0 })

    await expect(createService().whenIdle(60)).rejects.toThrow(/did not empty/)
  })
})
