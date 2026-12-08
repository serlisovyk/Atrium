import { describe, expect, test } from 'vitest'
import {
  toProjectRoom,
  toUserRoom,
  toWorkspaceRoom,
} from '@modules/realtime/realtime.utils'

const ID = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

describe('the room names', () => {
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
