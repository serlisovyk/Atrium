import { NOTIFICATIONS_PAGE_SIZE, type Notification } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'

const NOTIFICATIONS_PATH = '/api/v1/notifications'

const UNREAD_COUNT_PATH = `${NOTIFICATIONS_PATH}/unread-count`

const READ_ALL_PATH = `${NOTIFICATIONS_PATH}/read-all`

const READ_PATH_PATTERN = /^\/api\/v1\/notifications\/([^/]+)\/read$/

interface StubNotificationsOptions {
  unreadCount?: number
}

function toCursor({ createdAt, id }: Notification) {
  return `${createdAt}_${id}`
}

function newestFirst(first: Notification, second: Notification) {
  return toCursor(second).localeCompare(toCursor(first))
}

export function createNotificationsApi(
  initial: readonly Notification[] = [],
  options: StubNotificationsOptions = {},
) {
  let notifications = [...initial]

  let isListFailing = false

  let isCountFailing = false

  let isReadAllFailing = false

  const readIds: string[] = []

  const readAllRequests: string[] = []

  const readList = (url: URL) => {
    if (isListFailing) return errorResponse(500, 'INTERNAL')

    const cursor = url.searchParams.get('cursor')

    const rest = [...notifications]
      .sort(newestFirst)
      .filter((item) => cursor === null || toCursor(item) < cursor)

    const items = rest.slice(0, NOTIFICATIONS_PAGE_SIZE)

    const lastItem = items.at(-1)

    const hasMore = rest.length > items.length

    return Response.json({
      items,
      nextCursor: hasMore && lastItem ? toCursor(lastItem) : null,
    })
  }

  const readCount = () => {
    if (isCountFailing) return errorResponse(500, 'INTERNAL')

    const unread = notifications.filter(({ readAt }) => readAt === null)

    return Response.json({ count: options.unreadCount ?? unread.length })
  }

  const markRead = (notificationId: string) => {
    const found = notifications.some(({ id }) => id === notificationId)

    if (!found) return errorResponse(404, 'NOT_FOUND')

    readIds.push(notificationId)

    notifications = notifications.map((item) => {
      if (item.id !== notificationId) return item

      return { ...item, readAt: new Date().toISOString() }
    })

    return new Response(null, { status: 204 })
  }

  const markAllRead = () => {
    readAllRequests.push(READ_ALL_PATH)

    if (isReadAllFailing) return errorResponse(500, 'INTERNAL')

    notifications = notifications.map((item) => ({
      ...item,
      readAt: item.readAt ?? new Date().toISOString(),
    }))

    return new Response(null, { status: 204 })
  }

  const answer = (request: Request) => {
    const url = new URL(request.url)

    const { pathname } = url

    if (request.method === 'GET' && pathname === NOTIFICATIONS_PATH) {
      return readList(url)
    }

    if (request.method === 'GET' && pathname === UNREAD_COUNT_PATH) {
      return readCount()
    }

    if (request.method === 'POST' && pathname === READ_ALL_PATH) {
      return markAllRead()
    }

    const match = READ_PATH_PATTERN.exec(pathname)

    if (request.method === 'POST' && match) return markRead(match[1] ?? '')
  }

  const add = (notification: Notification) => {
    notifications = [...notifications, notification]
  }

  const failList = (isFailing: boolean) => {
    isListFailing = isFailing
  }

  const failCount = (isFailing: boolean) => {
    isCountFailing = isFailing
  }

  const failReadAll = (isFailing: boolean) => {
    isReadAllFailing = isFailing
  }

  return { answer, add, failList, failCount, failReadAll, readIds, readAllRequests }
}

export function stubNotificationsApi(
  initial: readonly Notification[] = [],
  options: StubNotificationsOptions = {},
) {
  const api = createNotificationsApi(initial, options)

  const fetchMock = stubFetchHandler((request) => {
    return api.answer(request) ?? errorResponse(404, 'NOT_FOUND')
  })

  return { fetchMock, ...api }
}
