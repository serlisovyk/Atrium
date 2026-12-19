import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Level } from 'pino'
import { MIN_CLIENT_ERROR_STATUS, MIN_SERVER_ERROR_STATUS } from '@common/errors'
import { API_PREFIX, LOG_LEVEL } from '@shared/constants'
import { getRequestId } from '@shared/request-context'
import { loggedRequestActorSchema, loggedRequestUrlSchema } from './logger.schema'
import { REDACTED_SEGMENT } from './logger.constants'
import type {
  LogPaths,
  LoggedRequestProps,
  ParsedRequestUrl,
  PathRules,
  SerializedRequest,
  SerializedResponse,
} from './logger.types'

const parsedUrls = new WeakMap<object, ParsedRequestUrl | null>()

export function createPathRules({
  secretSegments,
  quietPaths,
}: LogPaths): PathRules {
  const secretPattern = new RegExp(
    `^(/${API_PREFIX}/(?:${secretSegments.join('|')})/)[^/]+`,
  )

  return { secretPattern, quietPaths: new Set(quietPaths) }
}

export function toRequestId(): string {
  return getRequestId() ?? randomUUID()
}

export function toLoggedPath(url: string | undefined, rules: PathRules): string {
  const [path = ''] = (url ?? '').split('?')

  return path.replace(rules.secretPattern, `$1${REDACTED_SEGMENT}`)
}

export function serializeRequest(
  { method, url }: SerializedRequest,
  rules: PathRules,
) {
  return { method, path: toLoggedPath(url, rules) }
}

export function serializeResponse({ statusCode }: SerializedResponse) {
  return { statusCode }
}

function parseRequestUrl(request: IncomingMessage): ParsedRequestUrl | null {
  if (parsedUrls.has(request)) return parsedUrls.get(request) ?? null

  const parsed = loggedRequestUrlSchema.safeParse(request)
  const data = parsed.success ? parsed.data : null

  parsedUrls.set(request, data)

  return data
}

export function readRequestPath(request: IncomingMessage, rules: PathRules): string {
  const parsed = parseRequestUrl(request)

  if (!parsed) return ''

  return toLoggedPath(parsed.originalUrl ?? parsed.url, rules)
}

export function readRequestProps(request: IncomingMessage): LoggedRequestProps {
  const parsed = loggedRequestActorSchema.safeParse(request)

  if (!parsed.success) return {}

  const { user, workspace } = parsed.data

  return { userId: user?.id, workspaceId: workspace?.workspace.id }
}

export function toRequestLogLevel(
  request: IncomingMessage,
  response: ServerResponse,
  rules: PathRules,
): Level {
  if (response.statusCode >= MIN_SERVER_ERROR_STATUS) return LOG_LEVEL.ERROR

  if (response.statusCode >= MIN_CLIENT_ERROR_STATUS) return LOG_LEVEL.WARN

  if (rules.quietPaths.has(readRequestPath(request, rules))) return LOG_LEVEL.DEBUG

  return LOG_LEVEL.INFO
}

export function toRequestMessage(
  request: IncomingMessage,
  response: ServerResponse,
  rules: PathRules,
): string {
  return `${request.method} ${readRequestPath(request, rules)} ${response.statusCode}`
}

export function toErrorLogObject(
  _request: IncomingMessage,
  _response: ServerResponse,
  _error: Error,
  values: Record<string, unknown>,
) {
  return { res: values.res, responseTime: values.responseTime }
}
