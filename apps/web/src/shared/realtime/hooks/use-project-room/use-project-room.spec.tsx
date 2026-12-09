import { renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { fakeSocket } from '@shared/testing/fake-socket'
import { useProjectRoom } from './use-project-room'

const ID = '3f9c1b7e-2d4a-4e8f-9a6b-1c5d7e9f0a11'

describe('useProjectRoom', () => {
  test('joins the room of the project, again after a reconnect', () => {
    fakeSocket.connected = true

    renderHook(() => useProjectRoom(ID))

    expect(fakeSocket.emit).toHaveBeenCalledWith(SOCKET_EVENT.JOIN_PROJECT, {
      projectId: ID,
    })

    fakeSocket.serverDisconnects()
    fakeSocket.serverConnects()

    expect(fakeSocket.emit).toHaveBeenCalledTimes(2)
  })

  test('leaves the room when the page is left, so the others stop seeing the tab', () => {
    fakeSocket.connected = true

    const { unmount } = renderHook(() => useProjectRoom(ID))

    fakeSocket.emit.mockClear()
    unmount()

    expect(fakeSocket.emit).toHaveBeenCalledWith(SOCKET_EVENT.LEAVE_PROJECT, {
      projectId: ID,
    })
  })

  test('does not join again on a reconnect once it has left', () => {
    fakeSocket.connected = true

    const { unmount } = renderHook(() => useProjectRoom(ID))

    unmount()
    fakeSocket.emit.mockClear()
    fakeSocket.serverDisconnects()
    fakeSocket.serverConnects()

    expect(fakeSocket.emit).not.toHaveBeenCalled()
  })
})
