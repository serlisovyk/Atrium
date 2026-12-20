import type { LogRedact } from './logger.types'

export const REDACTED_SEGMENT = '[redacted]'

export const LOG_ATTRIBUTE_KEYS = { reqId: 'requestId' } as const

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

export const PRETTY_TRANSPORT = {
  target: 'pino-pretty',
  options: {
    singleLine: true,
    translateTime: 'SYS:HH:MM:ss.l',
    ignore: 'pid,hostname,req,res',
  },
} as const

export const LOG_STREAM = Symbol('LOG_STREAM')
