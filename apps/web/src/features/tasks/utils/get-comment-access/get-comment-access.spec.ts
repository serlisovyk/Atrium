import { describe, expect, test } from 'vitest'
import { FEED_ADA, OTHER_COMMENT, OWN_COMMENT } from '../../testing'
import { getCommentAccess } from './get-comment-access'

const USER_ID = FEED_ADA.id

describe('getCommentAccess', () => {
  test.each(['owner', 'admin', 'member', 'guest'] as const)(
    'lets a %s edit and delete their own comment',
    (role) => {
      expect(getCommentAccess(role, USER_ID, OWN_COMMENT, false)).toEqual({
        canEdit: true,
        canDelete: true,
      })
    },
  )

  test.each(['owner', 'admin'] as const)(
    'lets an %s delete the comment of another but not edit it',
    (role) => {
      expect(getCommentAccess(role, USER_ID, OTHER_COMMENT, false)).toEqual({
        canEdit: false,
        canDelete: true,
      })
    },
  )

  test.each(['member', 'guest'] as const)(
    'lets a %s neither edit nor delete the comment of another',
    (role) => {
      expect(getCommentAccess(role, USER_ID, OTHER_COMMENT, false)).toEqual({
        canEdit: false,
        canDelete: false,
      })
    },
  )

  test('allows nothing in an archived project', () => {
    expect(getCommentAccess('owner', USER_ID, OWN_COMMENT, true)).toEqual({
      canEdit: false,
      canDelete: false,
    })
  })
})
