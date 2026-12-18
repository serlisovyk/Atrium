import type { IncomingMessage } from 'node:http'
import type { Level } from 'pino'
import { MIN_CLIENT_ERROR_STATUS, MIN_SERVER_ERROR_STATUS } from '@common/errors'
import { loggedRequestSchema } from './logger.schema'
import {
  HEALTH_PATH,
  REDACTED_SEGMENT,
  SECRET_PATH_PATTERN,
} from './logger.constants'
import type { RequestProps } from './logger.types'

export function toLoggedPath(url: string | undefined): string {
  const [path = ''] = (url ?? '').split('?')

  return path.replace(SECRET_PATH_PATTERN, `$1${REDACTED_SEGMENT}`)
}

export function toLogLevel(statusCode: number, path: string): Level {
  if (statusCode >= MIN_SERVER_ERROR_STATUS) return 'error'

  if (statusCode >= MIN_CLIENT_ERROR_STATUS) return 'warn'

  if (path === HEALTH_PATH) return 'debug'

  return 'info'
}

export function readRequestPath(request: IncomingMessage): string {
  const parsed = loggedRequestSchema.safeParse(request)

  if (!parsed.success) return ''

  return toLoggedPath(parsed.data.originalUrl ?? parsed.data.url)
}

export function readRequestProps(request: IncomingMessage): RequestProps {
  const parsed = loggedRequestSchema.safeParse(request)

  if (!parsed.success) return {}

  const { user, workspace } = parsed.data

  return { userId: user?.id, workspaceId: workspace?.workspace.id }
}
