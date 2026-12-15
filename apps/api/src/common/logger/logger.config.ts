import { randomUUID } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Params } from 'nestjs-pino'
import type { LevelWithSilent } from 'pino'
import { getRequestId } from '@common/request-context'
import {
  readRequestPath,
  readRequestProps,
  toLoggedPath,
  toLogLevel,
} from './logger.utils'
import { LOG_REDACT, PRETTY_TRANSPORT } from './logger.constants'
import type {
  LogDestination,
  SerializedRequest,
  SerializedResponse,
} from './logger.types'

function describeRequest(
  request: IncomingMessage,
  response: ServerResponse,
): string {
  return `${request.method} ${readRequestPath(request)} ${response.statusCode}`
}

export function getLoggerConfig(
  level: LevelWithSilent,
  isProduction: boolean,
  destination: LogDestination,
): Params {
  const options = {
    level,
    redact: LOG_REDACT,
    genReqId: () => getRequestId() ?? randomUUID(),
    quietReqLogger: true,
    customAttributeKeys: { reqId: 'requestId' },
    serializers: {
      req: ({ method, url }: SerializedRequest) => ({
        method,
        path: toLoggedPath(url),
      }),
      res: ({ statusCode }: SerializedResponse) => ({ statusCode }),
    },
    customProps: readRequestProps,
    customLogLevel: (request: IncomingMessage, response: ServerResponse) =>
      toLogLevel(response.statusCode, readRequestPath(request)),
    customSuccessMessage: describeRequest,
    customErrorMessage: describeRequest,
    customErrorObject: (
      _request: IncomingMessage,
      _response: ServerResponse,
      _error: Error,
      values: Record<string, unknown>,
    ) => ({ res: values.res, responseTime: values.responseTime }),
  }

  if (destination) return { pinoHttp: [options, destination] }

  if (isProduction) return { pinoHttp: options }

  return { pinoHttp: { ...options, transport: PRETTY_TRANSPORT } }
}
