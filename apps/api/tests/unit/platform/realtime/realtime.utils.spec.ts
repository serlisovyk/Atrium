import { describe, expect, test } from 'vitest'
import { SOCKET_ERROR_CODE } from '@atrium/shared'
import {
  readHandshakeToken,
  readProjectId,
  toPresenceUsers,
  toProjectRoom,
  toSocketError,
  toUserRoom,
  toWorkspaceRoom,
} from '@modules/platform/realtime/realtime.utils'

const ID = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

describe('toUserRoom, toWorkspaceRoom and toProjectRoom', () => {
  test('name the kind of the room and its id', () => {
    expect(toUserRoom(ID)).toBe(`user:${ID}`)
    expect(toWorkspaceRoom(ID)).toBe(`workspace:${ID}`)
    expect(toProjectRoom(ID)).toBe(`project:${ID}`)
  })

  test('differ between kinds for one id, so an id cannot cross rooms', () => {
    const names = new Set([toUserRoom(ID), toWorkspaceRoom(ID), toProjectRoom(ID)])

    expect(names.size).toBe(3)
  })
})

describe('toPresenceUsers', () => {
  const ada = { id: 'u1', name: 'Ada', avatarUrl: null }
  const bob = { id: 'u2', name: 'Bob', avatarUrl: null }

  test('makes one entry per person, whatever the number of sockets', () => {
    expect(toPresenceUsers([ada, bob, ada])).toEqual([ada, bob])
  })

  test('orders by name, then id', () => {
    const other = { id: 'u0', name: 'Ada', avatarUrl: null }

    expect(toPresenceUsers([bob, ada, other])).toEqual([other, ada, bob])
  })

  test('leaves out the excluded people and sockets without an account', () => {
    expect(toPresenceUsers([ada, bob, {}], ['u1'])).toEqual([bob])
  })
})

describe('readProjectId', () => {
  test('takes the id out of a project room only', () => {
    expect(readProjectId(toProjectRoom(ID))).toBe(ID)
    expect(readProjectId(toWorkspaceRoom(ID))).toBeNull()
    expect(readProjectId(toUserRoom(ID))).toBeNull()
    expect(readProjectId('socket-id')).toBeNull()
  })
})

describe('readHandshakeToken', () => {
  test('reads the token of the auth object', () => {
    expect(readHandshakeToken({ token: 'abc' })).toBe('abc')
  })

  test('gives nothing for a missing token or a non-object auth', () => {
    expect(readHandshakeToken({})).toBeUndefined()
    expect(readHandshakeToken(null)).toBeUndefined()
    expect(readHandshakeToken(undefined)).toBeUndefined()
    expect(readHandshakeToken('token')).toBeUndefined()
  })
})

describe('toSocketError', () => {
  test.each([SOCKET_ERROR_CODE.UNAUTHORIZED, SOCKET_ERROR_CODE.INTERNAL])(
    'carries the code %s in the message and in data.code',
    (code) => {
      const error = toSocketError(code)

      expect(error).toBeInstanceOf(Error)
      expect(error.message).toBe(code)
      expect(error.data).toEqual({ code })
    },
  )
})
