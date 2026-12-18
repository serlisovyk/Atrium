import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Params } from 'nestjs-pino'
import type { LevelWithSilent } from 'pino'
import {
  createPathRules,
  readRequestProps,
  serializeRequest,
  serializeResponse,
  toErrorLogObject,
  toRequestId,
  toRequestLogLevel,
  toRequestMessage,
} from './logger.utils'
import { LOG_ATTRIBUTE_KEYS, LOG_REDACT, PRETTY_TRANSPORT } from './logger.constants'
import type { LogDestination, LogPaths, SerializedRequest } from './logger.types'

export function getLoggerConfig(
  level: LevelWithSilent,
  isProduction: boolean,
  destination: LogDestination,
  paths: LogPaths,
): Params {
  const rules = createPathRules(paths)

  const options = {
    level,
    redact: LOG_REDACT,
    genReqId: toRequestId,
    quietReqLogger: true,
    customAttributeKeys: LOG_ATTRIBUTE_KEYS,
    serializers: {
      req: (request: SerializedRequest) => serializeRequest(request, rules),
      res: serializeResponse,
    },
    customProps: readRequestProps,
    customLogLevel: (request: IncomingMessage, response: ServerResponse) =>
      toRequestLogLevel(request, response, rules),
    customSuccessMessage: (request: IncomingMessage, response: ServerResponse) =>
      toRequestMessage(request, response, rules),
    customErrorMessage: (request: IncomingMessage, response: ServerResponse) =>
      toRequestMessage(request, response, rules),
    customErrorObject: toErrorLogObject,
  }

  if (destination) return { pinoHttp: [options, destination] }

  if (isProduction) return { pinoHttp: options }

  return { pinoHttp: { ...options, transport: PRETTY_TRANSPORT } }
}
