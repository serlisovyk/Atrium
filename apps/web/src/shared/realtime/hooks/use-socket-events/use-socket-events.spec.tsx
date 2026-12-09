import { renderHook } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { TAB_ID } from '@shared/api'
import { fakeSocket } from '@shared/testing/fake-socket'
import { useSocketEvents } from './use-socket-events'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const schema = z.object({ originId: z.uuid().nullable(), name: z.string() })

const SUBSCRIPTIONS = [
  { name: 'thing:created', schema },
  { name: 'thing:updated', schema },
]

describe('useSocketEvents', () => {
  test('hands the validated event to the handler', () => {
    const handler = vi.fn()

    renderHook(() => useSocketEvents(SUBSCRIPTIONS, handler))

    fakeSocket.serverEmits('thing:created', { originId: OTHER_TAB_ID, name: 'a' })
    fakeSocket.serverEmits('thing:updated', { originId: null, name: 'b' })

    expect(handler.mock.calls).toEqual([
      [{ originId: OTHER_TAB_ID, name: 'a' }],
      [{ originId: null, name: 'b' }],
    ])
  })

  test('skips the echo of its own tab', () => {
    const handler = vi.fn()

    renderHook(() => useSocketEvents(SUBSCRIPTIONS, handler))

    fakeSocket.serverEmits('thing:created', { originId: TAB_ID, name: 'a' })

    expect(handler).not.toHaveBeenCalled()
  })

  test('drops a payload that fails its schema', () => {
    const handler = vi.fn()

    renderHook(() => useSocketEvents(SUBSCRIPTIONS, handler))

    fakeSocket.serverEmits('thing:created', { originId: null, name: 7 })
    fakeSocket.serverEmits('thing:created', undefined)

    expect(handler).not.toHaveBeenCalled()
  })

  test('stops listening when it unmounts', () => {
    const handler = vi.fn()

    const { unmount } = renderHook(() => useSocketEvents(SUBSCRIPTIONS, handler))

    unmount()

    fakeSocket.serverEmits('thing:created', { originId: null, name: 'a' })

    expect(handler).not.toHaveBeenCalled()
    expect(fakeSocket.listenerCount('thing:created')).toBe(0)
  })
})
