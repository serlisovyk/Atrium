import { describe, expect, test } from 'vitest'
import { NOTIFICATION_TYPE, type NotificationType } from '@atrium/shared'
import type { NewNotification } from '@modules/activity/notifications'
import {
  encodeNotificationCursor,
  groupByTarget,
  toCandidateIds,
  toCollapsedData,
  toBeforePosition,
  toNewData,
  toNotifyJobId,
} from '@modules/activity/notifications/notifications.utils'

const SCOPE = { workspaceId: 'workspace', projectId: 'project' }

function onTask(
  userId: string,
  taskId: string,
  type: NotificationType = NOTIFICATION_TYPE.TASK_COMMENTED,
): NewNotification {
  return { userId, type, ...SCOPE, taskId }
}

describe('toBeforePosition', () => {
  test('decodes a cursor into the position it stands for', () => {
    const position = { createdAt: new Date('2026-12-01T10:00:00.000Z'), id: 'n-1' }

    expect(toBeforePosition(encodeNotificationCursor(position))).toEqual(position)
  })

  test('gives nothing for no cursor', () => {
    expect(toBeforePosition(undefined)).toBeUndefined()
  })
})

describe('toNewData', () => {
  test('starts the count of a task notification at one and keeps the data', () => {
    expect(toNewData({ ...onTask('a', 't'), data: { commentId: 'c' } })).toEqual({
      count: 1,
      commentId: 'c',
    })
  })

  test('leaves the data of a notification without a task as it is', () => {
    expect(
      toNewData({
        userId: 'a',
        type: NOTIFICATION_TYPE.INVITE_ACCEPTED,
        data: { role: 'member' },
      }),
    ).toEqual({ role: 'member' })
    expect(
      toNewData({ userId: 'a', type: NOTIFICATION_TYPE.INVITE_ACCEPTED }),
    ).toEqual({})
  })
})

describe('toCollapsedData', () => {
  test('takes the new data and counts one more than the old row', () => {
    expect(
      toCollapsedData(
        { ...onTask('a', 't'), data: { commentId: 'new' } },
        { count: 2, commentId: 'old' },
      ),
    ).toEqual({ count: 3, commentId: 'new' })
  })

  test.each([
    [{}, 2],
    [{ count: 0 }, 2],
    [{ count: 'x' }, 2],
    [null, 2],
    ['count', 2],
    [{ count: 3, commentId: 'a' }, 4],
  ])('counts a row with the data %j as %i', (previous, expected) => {
    expect(toCollapsedData(onTask('a', 't'), previous)).toEqual({ count: expected })
  })
})

describe('groupByTarget', () => {
  test('groups the inputs of one type and one task, in their order', () => {
    const groups = groupByTarget([
      onTask('a', 't1'),
      onTask('b', 't1'),
      onTask('a', 't2'),
      onTask('c', 't1', NOTIFICATION_TYPE.TASK_ASSIGNED),
    ])

    expect(groups.map((group) => group.map(({ userId }) => userId))).toEqual([
      ['a', 'b'],
      ['a'],
      ['c'],
    ])
  })

  test('groups the inputs without a task by their type', () => {
    const input = { type: NOTIFICATION_TYPE.INVITE_ACCEPTED, workspaceId: 'w' }

    expect(
      groupByTarget([
        { ...input, userId: 'a' },
        { ...input, userId: 'b' },
      ]),
    ).toHaveLength(1)
  })

  test('is empty for nothing', () => {
    expect(groupByTarget([])).toEqual([])
  })
})

describe('toCandidateIds', () => {
  test('keeps each person once, without the empty ones and without the actor', () => {
    expect(toCandidateIds(['a', null, 'b', 'a', 'actor'], 'actor')).toEqual([
      'a',
      'b',
    ])
  })

  test('is empty when only the actor is left', () => {
    expect(toCandidateIds(['actor', null], 'actor')).toEqual([])
  })
})

describe('toNotifyJobId', () => {
  test('joins the name and the parts with underscores, never a colon', () => {
    expect(toNotifyJobId('task_commented', ['comment', 1765879200000])).toBe(
      'task_commented_comment_1765879200000',
    )
  })
})
