import { renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { fakeSocket } from '@shared/testing/fake-socket'
import { useWorkspaceRoom } from './use-workspace-room'

const ID = '3f9c1b7e-2d4a-4e8f-9a6b-1c5d7e9f0a11'

describe('useWorkspaceRoom', () => {
  test('joins the room at once when the socket is connected', () => {
    fakeSocket.connected = true

    renderHook(() => useWorkspaceRoom(ID))

    expect(fakeSocket.emit).toHaveBeenCalledWith(SOCKET_EVENT.JOIN_WORKSPACE, {
      workspaceId: ID,
    })
  })

  test('waits for the connection and joins again after every reconnect', () => {
    renderHook(() => useWorkspaceRoom(ID))

    expect(fakeSocket.emit).not.toHaveBeenCalled()

    fakeSocket.serverConnects()
    fakeSocket.serverDisconnects()
    fakeSocket.serverConnects()

    expect(fakeSocket.emit).toHaveBeenCalledTimes(2)
  })

  test('stops joining when it unmounts', () => {
    const { unmount } = renderHook(() => useWorkspaceRoom(ID))

    unmount()
    fakeSocket.serverConnects()

    expect(fakeSocket.emit).not.toHaveBeenCalled()
  })
})
