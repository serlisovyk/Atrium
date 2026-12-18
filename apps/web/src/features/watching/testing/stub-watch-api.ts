import type { Task } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'

const WATCH_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/tasks\/(\d+)\/watch$/

interface WatchApiOptions {
  watching?: readonly string[]
  others?: number
}

export function createWatchApi({ watching = [], others = 0 }: WatchApiOptions = {}) {
  const watchedKeys = new Set(watching)

  let isWriteFailing = false

  const writes: string[] = []

  const answer = (request: Request) => {
    const match = WATCH_PATH_PATTERN.exec(new URL(request.url).pathname)

    if (!match || (request.method !== 'PUT' && request.method !== 'DELETE')) return

    const taskKey = `${match[1]}-${match[2]}`

    writes.push(`${request.method} ${taskKey}`)

    if (isWriteFailing) return errorResponse(500, 'INTERNAL')

    if (request.method === 'PUT') watchedKeys.add(taskKey)
    else watchedKeys.delete(taskKey)

    return new Response(null, { status: 204 })
  }

  const getWatch = ({ key }: Task) => {
    const isWatching = watchedKeys.has(key)

    return { isWatching, watcherCount: others + (isWatching ? 1 : 0) }
  }

  const failWrites = (isFailing: boolean) => {
    isWriteFailing = isFailing
  }

  return { answer, getWatch, failWrites, writes }
}

export function stubWatchAlongside(
  fetchMock: ReturnType<typeof stubFetchHandler>,
  watch: ReturnType<typeof createWatchApi>,
) {
  return stubFetchHandler((request) => watch.answer(request) ?? fetchMock(request))
}
