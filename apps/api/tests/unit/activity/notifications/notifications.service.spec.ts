import { EventEmitter2 } from '@nestjs/event-emitter'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { NOTIFICATION_TYPE, type NotificationType } from '@atrium/shared'
import {
  NotificationsService,
  type NewNotification,
} from '@modules/activity/notifications'
import { NotificationsRepository } from '@modules/activity/notifications/notifications.repository'
import { AvatarUrlsService } from '@modules/platform/files/avatars'
import { PrismaService } from '@common/prisma'
import { NOTIFICATION_BUS_EVENT } from '@shared/constants'
import { createStub } from '@tests/support/fakes/create-stub'

const calls: string[] = []

const repository = {
  insertManyAndReturn: vi.fn(),
  selectUnreadOfTargets: vi.fn(),
  updateUnreadCollapsed: vi.fn(),
}

const emitAsync = vi.fn((name: string) => {
  calls.push(`emit ${name}`)

  return Promise.resolve([])
})

async function runTransaction<Result>(work: () => Promise<Result>) {
  calls.push('begin')

  const result = await work()

  calls.push('commit')

  return result
}

const prisma = createStub(PrismaService, { runTransaction })

const runTransactionSpy = vi.spyOn(prisma, 'runTransaction')

const SCOPE = { workspaceId: 'workspace', projectId: 'project' }

function comment(userId: string, data = {}): NewNotification {
  return {
    userId,
    type: NOTIFICATION_TYPE.TASK_COMMENTED,
    actorId: 'actor',
    ...SCOPE,
    taskId: 'task',
    data,
  }
}

function created(
  userId: string,
  id: string,
  type: NotificationType = NOTIFICATION_TYPE.TASK_COMMENTED,
) {
  return { id, userId, type }
}

function createService() {
  return new NotificationsService(
    createStub(NotificationsRepository, repository),
    prisma,
    createStub(EventEmitter2, { emitAsync }),
    createStub(AvatarUrlsService, {}),
  )
}

beforeEach(() => {
  calls.length = 0
  vi.clearAllMocks()
  repository.selectUnreadOfTargets.mockResolvedValue([])
  repository.updateUnreadCollapsed.mockImplementation((changes: { id: string }[]) =>
    Promise.resolve(new Set(changes.map(({ id }) => id))),
  )
  repository.insertManyAndReturn.mockImplementation((rows: NewNotification[]) =>
    Promise.resolve(
      rows.map(({ userId, type }) => created(userId, `id-${userId}`, type)),
    ),
  )
})

describe('NotificationsService.publish', () => {
  test('does nothing for no recipients', async () => {
    await createService().publish([])

    expect(runTransactionSpy).not.toHaveBeenCalled()
    expect(emitAsync).not.toHaveBeenCalled()
  })

  test('inserts one row per recipient with the count of one, in one call', async () => {
    await createService().publish([
      comment('a', { commentId: 'c1' }),
      comment('b', { commentId: 'c1' }),
    ])

    expect(repository.insertManyAndReturn).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ userId: 'a', data: { count: 1, commentId: 'c1' } }),
      expect.objectContaining({ userId: 'b', data: { count: 1, commentId: 'c1' } }),
    ])
  })

  test('emits notification.created for every row after the commit, never before', async () => {
    await createService().publish([comment('a'), comment('b')])

    expect(calls).toEqual([
      'begin',
      'commit',
      `emit ${NOTIFICATION_BUS_EVENT.CREATED}`,
      `emit ${NOTIFICATION_BUS_EVENT.CREATED}`,
    ])
    expect(emitAsync).toHaveBeenNthCalledWith(
      1,
      NOTIFICATION_BUS_EVENT.CREATED,
      created('a', 'id-a'),
    )
  })

  test('updates an unread notification of the same task instead of adding a row', async () => {
    repository.selectUnreadOfTargets.mockResolvedValue([
      {
        id: 'old',
        userId: 'a',
        type: NOTIFICATION_TYPE.TASK_COMMENTED,
        taskId: 'task',
        data: { count: 2, commentId: 'c1' },
      },
    ])

    await createService().publish([
      comment('a', { commentId: 'c2' }),
      comment('b', { commentId: 'c2' }),
    ])

    expect(repository.selectUnreadOfTargets).toHaveBeenCalledExactlyOnceWith([
      {
        type: NOTIFICATION_TYPE.TASK_COMMENTED,
        taskId: 'task',
        userIds: ['a', 'b'],
      },
    ])
    expect(repository.updateUnreadCollapsed).toHaveBeenCalledExactlyOnceWith(
      [
        {
          id: 'old',
          actorId: 'actor',
          data: { count: 3, commentId: 'c2' },
        },
      ],
      expect.any(Date),
    )
    expect(repository.insertManyAndReturn).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ userId: 'b' }),
    ])
    expect(emitAsync).toHaveBeenCalledWith(
      NOTIFICATION_BUS_EVENT.CREATED,
      created('a', 'old'),
    )
  })

  test('adds a row when the unread one was read between the lookup and the update', async () => {
    repository.selectUnreadOfTargets.mockResolvedValue([
      {
        id: 'old',
        userId: 'a',
        type: NOTIFICATION_TYPE.TASK_COMMENTED,
        taskId: 'task',
        data: {},
      },
    ])
    repository.updateUnreadCollapsed.mockResolvedValue(new Set())

    await createService().publish([comment('a')])

    expect(repository.insertManyAndReturn).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ userId: 'a', data: { count: 1 } }),
    ])
    expect(emitAsync).toHaveBeenCalledExactlyOnceWith(
      NOTIFICATION_BUS_EVENT.CREATED,
      created('a', 'id-a'),
    )
  })

  test('never looks for an unread row of a notification without a task', async () => {
    await createService().publish([
      {
        userId: 'a',
        type: NOTIFICATION_TYPE.INVITE_ACCEPTED,
        workspaceId: 'workspace',
        data: { role: 'member' },
      },
    ])

    expect(repository.selectUnreadOfTargets).not.toHaveBeenCalled()
    expect(repository.insertManyAndReturn).toHaveBeenCalledExactlyOnceWith([
      expect.objectContaining({ data: { role: 'member' } }),
    ])
  })

  test('looks for the unread rows of every type and task in one query', async () => {
    await createService().publish([
      comment('a'),
      { ...comment('a'), type: NOTIFICATION_TYPE.TASK_ASSIGNED },
    ])

    expect(repository.selectUnreadOfTargets).toHaveBeenCalledExactlyOnceWith([
      { type: NOTIFICATION_TYPE.TASK_COMMENTED, taskId: 'task', userIds: ['a'] },
      { type: NOTIFICATION_TYPE.TASK_ASSIGNED, taskId: 'task', userIds: ['a'] },
    ])
  })
})
