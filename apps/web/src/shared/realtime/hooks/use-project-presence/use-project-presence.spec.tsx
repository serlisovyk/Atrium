import { act, renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { fakeSocket } from '@shared/testing/fake-socket'
import { useProjectPresence } from './use-project-presence'

const ID = '3f9c1b7e-2d4a-4e8f-9a6b-1c5d7e9f0a11'
const OTHER_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const ADA = {
  id: '6e5b4a8b-0f4c-4e5d-9b4f-4acd0e5c4f06',
  name: 'Ada',
  avatarUrl: null,
}
const BOB = {
  id: '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
  name: 'Bob',
  avatarUrl: null,
}

function present(projectId: string, users: readonly object[]) {
  act(() =>
    fakeSocket.serverEmits(SOCKET_EVENT.PROJECT_PRESENCE, { projectId, users }),
  )
}

describe('useProjectPresence', () => {
  test('is empty until the server sends the list', () => {
    const { result } = renderHook(() => useProjectPresence(ID))

    expect(result.current).toEqual([])
  })

  test('holds the latest list of its project', () => {
    const { result } = renderHook(() => useProjectPresence(ID))

    present(ID, [ADA])
    present(ID, [ADA, BOB])

    expect(result.current).toEqual([ADA, BOB])

    present(ID, [BOB])

    expect(result.current).toEqual([BOB])
  })

  test('ignores the list of another project and a payload that is not a list', () => {
    const { result } = renderHook(() => useProjectPresence(ID))

    present(OTHER_ID, [ADA])
    act(() =>
      fakeSocket.serverEmits(SOCKET_EVENT.PROJECT_PRESENCE, { projectId: ID }),
    )

    expect(result.current).toEqual([])
  })

  test('forgets the list of the project it left', () => {
    const { result, rerender } = renderHook(({ id }) => useProjectPresence(id), {
      initialProps: { id: ID },
    })

    present(ID, [ADA])
    rerender({ id: OTHER_ID })

    expect(result.current).toEqual([])
  })

  test('keeps the last list while the socket is down, and swaps it for the next one', () => {
    const { result } = renderHook(() => useProjectPresence(ID))

    present(ID, [ADA])
    act(() => fakeSocket.serverDisconnects())

    expect(result.current).toEqual([ADA])

    act(() => fakeSocket.serverConnects())

    expect(result.current).toEqual([ADA])

    present(ID, [BOB])

    expect(result.current).toEqual([BOB])
  })

  test('stops listening when it unmounts', () => {
    const { unmount } = renderHook(() => useProjectPresence(ID))

    unmount()

    expect(fakeSocket.listenerCount(SOCKET_EVENT.PROJECT_PRESENCE)).toBe(0)
  })
})
