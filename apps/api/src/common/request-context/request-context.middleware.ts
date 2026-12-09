import type { NextFunction, Request } from 'express'
import { TAB_ID_HEADER, tabIdSchema } from '@atrium/shared'
import { requestContextStorage } from './request-context.storage'

export function requestContextMiddleware(
  request: Pick<Request, 'headers'>,
  _response: unknown,
  next: NextFunction,
): void {
  const header = request.headers[TAB_ID_HEADER]

  const parsed = tabIdSchema.safeParse(header)

  const tabId = parsed.success ? parsed.data : null

  requestContextStorage.run({ tabId }, next)
}
