import { describe, expect, test } from 'vitest'
import { DOCUMENT_ATTACHMENT, PICTURE_ATTACHMENT } from '../../testing'
import { canRemoveAttachment } from './can-remove-attachment'

const USER_ID = PICTURE_ATTACHMENT.createdBy?.id

describe('canRemoveAttachment', () => {
  test.each(['owner', 'admin', 'member'] as const)(
    'lets a %s remove a file of anyone',
    (role) => {
      expect(canRemoveAttachment(role, USER_ID, DOCUMENT_ATTACHMENT, false)).toBe(
        true,
      )
    },
  )

  test('lets a guest remove only their own file', () => {
    expect(canRemoveAttachment('guest', USER_ID, PICTURE_ATTACHMENT, false)).toBe(
      true,
    )
    expect(canRemoveAttachment('guest', USER_ID, DOCUMENT_ATTACHMENT, false)).toBe(
      false,
    )
    expect(canRemoveAttachment('guest', undefined, DOCUMENT_ATTACHMENT, false)).toBe(
      false,
    )
  })

  test('removes nothing in an archived project', () => {
    expect(canRemoveAttachment('owner', USER_ID, PICTURE_ATTACHMENT, true)).toBe(
      false,
    )
  })
})
