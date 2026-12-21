import { describe, expect, test } from 'vitest'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import { buildNotificationPreferences } from '../../testing'
import { patchNotificationPreference } from './patch-notification-preference'

const LIST = buildNotificationPreferences([NOTIFICATION_TYPE.INVITE_ACCEPTED])

describe('patchNotificationPreference', () => {
  test('sets the flag of the one type and keeps the order and the others', () => {
    const patched = patchNotificationPreference(
      LIST,
      NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      false,
    )

    expect(patched.map(({ type }) => type)).toEqual(LIST.map(({ type }) => type))
    expect(
      patched.filter(({ enabled }) => !enabled).map(({ type }) => type),
    ).toEqual([
      NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      NOTIFICATION_TYPE.INVITE_ACCEPTED,
    ])
  })

  test('keeps the value of a type that is not toggled, a disabled one too', () => {
    const patched = patchNotificationPreference(
      LIST,
      NOTIFICATION_TYPE.TASK_ASSIGNED,
      false,
    )

    expect(
      patched.find(({ type }) => type === NOTIFICATION_TYPE.INVITE_ACCEPTED)
        ?.enabled,
    ).toBe(false)
  })

  test('does not change the list it was given', () => {
    patchNotificationPreference(LIST, NOTIFICATION_TYPE.TASK_ASSIGNED, false)

    expect(
      LIST.every(({ type, enabled }) => enabled || type === 'invite_accepted'),
    ).toBe(true)
  })
})
