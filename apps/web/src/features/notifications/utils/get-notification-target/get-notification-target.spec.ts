import { describe, expect, test } from 'vitest'
import { buildNotification } from '../../testing'
import { getNotificationTarget } from './get-notification-target'

describe('getNotificationTarget', () => {
  test('is the task when the notification has one', () => {
    expect(getNotificationTarget(buildNotification(1))).toEqual({
      kind: 'task',
      slug: 'ada-lab',
      key: 'WEB',
      number: 12,
    })
  })

  test('is the project when the task is gone', () => {
    const notification = buildNotification(1, { task: null })

    expect(getNotificationTarget(notification)).toEqual({
      kind: 'project',
      slug: 'ada-lab',
      key: 'WEB',
    })
  })

  test('is the workspace when the project is gone too', () => {
    const notification = buildNotification(1, { task: null, project: null })

    expect(getNotificationTarget(notification)).toEqual({
      kind: 'workspace',
      slug: 'ada-lab',
    })
  })

  test('is nothing when the workspace is gone', () => {
    const notification = buildNotification(1, {
      task: null,
      project: null,
      workspace: null,
    })

    expect(getNotificationTarget(notification)).toBeUndefined()
  })
})
