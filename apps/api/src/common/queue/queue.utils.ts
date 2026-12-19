import type { Logger } from '@nestjs/common'
import type { ConnectionOptions, Queue } from 'bullmq'
import { toErrorReason } from '@shared/utils'
import { DEFAULT_REDIS_PORT, SECURE_REDIS_PROTOCOL } from './queue.constants'

export function toQueueConnection(redisUrl: string): ConnectionOptions {
  const { protocol, hostname, port, username, password, pathname } = new URL(
    redisUrl,
  )

  const isSecure = protocol === SECURE_REDIS_PROTOCOL

  return {
    host: hostname,
    port: Number(port) || DEFAULT_REDIS_PORT,
    username: decodeURIComponent(username) || undefined,
    password: decodeURIComponent(password) || undefined,
    db: Number(pathname.slice(1)) || 0,
    tls: isSecure ? {} : undefined,
    maxRetriesPerRequest: null,
  }
}

export function warnOnQueueError(queue: Queue, logger: Logger): void {
  queue.on('error', (error: Error) => {
    logger.warn(`Queue error: ${toErrorReason(error)}`)
  })
}
