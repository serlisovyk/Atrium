import { describe, expect, test } from 'vitest'
import { OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'
import { OWN_TIME_ENTRY } from '../../testing'
import { getTimeEntryAccess } from './get-time-entry-access'

const OTHER_ENTRY = {
  ...OWN_TIME_ENTRY,
  author: { id: REGULAR_MEMBER.userId, name: 'Grace', avatarUrl: null },
}

describe('getTimeEntryAccess', () => {
  test('lets the author change and delete the entry', () => {
    expect(getTimeEntryAccess(true, OWNER_MEMBER.userId, OWN_TIME_ENTRY)).toBe(true)
  })

  test('gives nobody else the entry, an owner and an admin included', () => {
    expect(getTimeEntryAccess(true, OWNER_MEMBER.userId, OTHER_ENTRY)).toBe(false)
  })

  test('gives nothing to an author who may no longer log', () => {
    expect(getTimeEntryAccess(false, OWNER_MEMBER.userId, OWN_TIME_ENTRY)).toBe(
      false,
    )
  })

  test('gives nothing for an author whose account is gone', () => {
    expect(
      getTimeEntryAccess(true, OWNER_MEMBER.userId, {
        ...OWN_TIME_ENTRY,
        author: null,
      }),
    ).toBe(false)
  })

  test('gives nothing without a user', () => {
    expect(getTimeEntryAccess(true, undefined, OWN_TIME_ENTRY)).toBe(false)
  })
})
