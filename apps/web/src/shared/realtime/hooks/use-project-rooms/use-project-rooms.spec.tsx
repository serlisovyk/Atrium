import { renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { fakeSocket } from '@shared/testing/fake-socket'
import { useProjectRooms } from './use-project-rooms'

const FIRST_ID = '3f9c1b7e-2d4a-4e8f-9a6b-1c5d7e9f0a11'
const SECOND_ID = '7a2e5c90-6b1d-4f3a-8c47-2d9e0b1a5f22'

function joinOf(projectId: string) {
  return [SOCKET_EVENT.JOIN_PROJECT, { projectId }]
}

function leaveOf(projectId: string) {
  return [SOCKET_EVENT.LEAVE_PROJECT, { projectId }]
}

describe('useProjectRooms', () => {
  test('joins the room of every project, again after a reconnect', () => {
    fakeSocket.connected = true

    renderHook(() => useProjectRooms([FIRST_ID, SECOND_ID]))

    expect(fakeSocket.emit).toHaveBeenCalledWith(...joinOf(FIRST_ID))
    expect(fakeSocket.emit).toHaveBeenCalledWith(...joinOf(SECOND_ID))

    fakeSocket.serverDisconnects()
    fakeSocket.serverConnects()

    expect(fakeSocket.emit).toHaveBeenCalledTimes(4)
  })

  test('leaves every room when the page is left', () => {
    fakeSocket.connected = true

    const { unmount } = renderHook(() => useProjectRooms([FIRST_ID, SECOND_ID]))

    fakeSocket.emit.mockClear()
    unmount()

    expect(fakeSocket.emit).toHaveBeenCalledWith(...leaveOf(FIRST_ID))
    expect(fakeSocket.emit).toHaveBeenCalledWith(...leaveOf(SECOND_ID))
  })

  test('joins a project that appears and leaves one that goes', () => {
    fakeSocket.connected = true

    const { rerender } = renderHook(({ ids }) => useProjectRooms(ids), {
      initialProps: { ids: [FIRST_ID] },
    })

    fakeSocket.emit.mockClear()
    rerender({ ids: [SECOND_ID] })

    expect(fakeSocket.emit).toHaveBeenCalledWith(...leaveOf(FIRST_ID))
    expect(fakeSocket.emit).toHaveBeenCalledWith(...joinOf(SECOND_ID))
  })

  test('joins nothing without projects', () => {
    fakeSocket.connected = true

    renderHook(() => useProjectRooms([]))

    expect(fakeSocket.emit).not.toHaveBeenCalled()
  })
})
