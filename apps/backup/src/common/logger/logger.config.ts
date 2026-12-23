import type { Params } from 'nestjs-pino'
import type { LevelWithSilent } from 'pino'
import { PRETTY_TRANSPORT } from './logger.constants'

export function getLoggerConfig(
  level: LevelWithSilent,
  isProduction: boolean,
): Params {
  if (isProduction) return { pinoHttp: { level } }

  return { pinoHttp: { level, transport: PRETTY_TRANSPORT } }
}
