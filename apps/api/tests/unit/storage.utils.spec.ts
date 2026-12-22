import { describe, expect, test } from 'vitest'
import { toAccountKey, toTemporaryKey, toWorkspaceKey } from '@common/storage'

const TEMPORARY_KEY_PATTERN =
  /^tmp\/[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/

describe('toTemporaryKey', () => {
  test('puts a uuid under tmp/', () => {
    expect(toTemporaryKey()).toMatch(TEMPORARY_KEY_PATTERN)
  })

  test('never gives the same key twice', () => {
    expect(toTemporaryKey()).not.toBe(toTemporaryKey())
  })
})

describe('the permanent keys', () => {
  const temporaryKey = 'tmp/0195d6c0-0000-7000-8000-000000000001'

  test('put the file of an account under users/ with the same uuid', () => {
    expect(toAccountKey('user-id', temporaryKey)).toBe(
      'users/user-id/0195d6c0-0000-7000-8000-000000000001',
    )
  })

  test('put the file of a workspace under workspaces/ with the same uuid', () => {
    expect(toWorkspaceKey('workspace-id', temporaryKey)).toBe(
      'workspaces/workspace-id/0195d6c0-0000-7000-8000-000000000001',
    )
  })
})
