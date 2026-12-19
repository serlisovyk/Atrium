import { randomUUID } from 'node:crypto'
import type { NextFunction, Request } from 'express'
import { TAB_ID_HEADER, tabIdSchema } from '@atrium/shared'
import { requestIdSchema } from './request-context.schema'
import { REQUEST_ID_HEADER } from './request-context.constants'
import type { HeaderSetter } from './request-context.types'
import { requestContextStorage } from './request-context.storage'

export function requestContextMiddleware(
  request: Pick<Request, 'headers'>,
  response: HeaderSetter,
  next: NextFunction,
): void {
  const parsedTabId = tabIdSchema.safeParse(request.headers[TAB_ID_HEADER])

  const parsedRequestId = requestIdSchema.safeParse(
    request.headers[REQUEST_ID_HEADER.toLowerCase()],
  )

  const tabId = parsedTabId.success ? parsedTabId.data : null

  const requestId = parsedRequestId.success ? parsedRequestId.data : randomUUID()

  response.setHeader(REQUEST_ID_HEADER, requestId)

  requestContextStorage.run({ tabId, requestId }, next)
}
