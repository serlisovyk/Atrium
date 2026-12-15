import { API_PREFIX } from '@shared/constants'
import type { LogRedact } from './logger.types'

export const LOG_STREAM = Symbol('LOG_STREAM')

export const REDACTED_SEGMENT = '[redacted]'

export const LOG_REDACT: LogRedact = {
  paths: [
    'req.headers.authorization',
    'req.headers.cookie',
    'res.headers["set-cookie"]',
    'password',
    'currentPassword',
    'newPassword',
    '*.password',
    '*.currentPassword',
    '*.newPassword',
    'req.body.password',
    'req.body.currentPassword',
    'req.body.newPassword',
  ],
  censor: REDACTED_SEGMENT,
}

export const SECRET_PATH_PATTERN = new RegExp(
  `^(/${API_PREFIX}/(?:invites|password-reset)/)[^/]+`,
)

export const HEALTH_PATH = `/${API_PREFIX}/health`

export const PRETTY_TRANSPORT = {
  target: 'pino-pretty',
  options: {
    singleLine: true,
    translateTime: 'SYS:HH:MM:ss.l',
    ignore: 'pid,hostname,req,res',
  },
} as const
