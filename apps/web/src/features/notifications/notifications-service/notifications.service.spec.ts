import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { buildNotification } from '../testing'
import { notificationsService } from './notifications.service'

const CURSOR = '2026-12-16T11:00:00.000Z_0195d6c0-0000-7000-8000-000000000009'

function readRequest(fetchMock: ReturnType<typeof stubFetchHandler>) {
  const [request] = fetchMock.mock.calls[0] ?? []
  const url = new URL(request?.url ?? '')

  return {
    method: request?.method,
    pathname: url.pathname,
    params: Object.fromEntries(url.searchParams),
  }
}

describe('notificationsService', () => {
  test('list gets the first page without a cursor', async () => {
    const answer = { items: [buildNotification(1)], nextCursor: CURSOR }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(notificationsService.list(undefined)).resolves.toEqual(answer)

    expect(readRequest(fetchMock)).toEqual({
      method: 'GET',
      pathname: '/api/v1/notifications',
      params: {},
    })
  })

  test('list sends the cursor of the page it continues', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ items: [], nextCursor: null }),
    )

    await notificationsService.list(CURSOR)

    expect(readRequest(fetchMock).params).toEqual({ cursor: CURSOR })
  })

  test('list rejects a payload that is not a page of notifications', async () => {
    stubFetchHandler(() => Response.json({ items: [{ id: 1 }], nextCursor: null }))

    await expect(notificationsService.list(undefined)).rejects.toThrow()
  })

  test('unreadCount gets the number of unread notifications', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ count: 3 }))

    await expect(notificationsService.unreadCount()).resolves.toEqual({ count: 3 })

    expect(readRequest(fetchMock)).toMatchObject({
      method: 'GET',
      pathname: '/api/v1/notifications/unread-count',
    })
  })

  test('unreadCount rejects a negative count', async () => {
    stubFetchHandler(() => Response.json({ count: -1 }))

    await expect(notificationsService.unreadCount()).rejects.toThrow()
  })

  test('markRead posts to the notification and accepts an empty answer', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    const { id } = buildNotification(1)

    await notificationsService.markRead(id)

    expect(readRequest(fetchMock)).toMatchObject({
      method: 'POST',
      pathname: `/api/v1/notifications/${id}/read`,
    })
  })

  test('markAllRead posts to read-all and accepts an empty answer', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await notificationsService.markAllRead()

    expect(readRequest(fetchMock)).toMatchObject({
      method: 'POST',
      pathname: '/api/v1/notifications/read-all',
    })
  })
})
