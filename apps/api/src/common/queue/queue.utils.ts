import type { Logger } from '@nestjs/common'
import type { ConnectionOptions, Queue } from 'bullmq'
import { toErrorReason } from '@shared/utils'
import { DEFAULT_REDIS_PORT, SECURE_REDIS_PROTOCOL } from './queue.constants'
import type { JobAttempt } from './queue.types'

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

export function logFailedJob(
  logger: Logger,
  job: JobAttempt | undefined,
  error: Error,
): void {
  if (!job) {
    logger.error(`A job failed: ${error.message}`)

    return
  }

  const { name, id, attemptsMade, opts } = job

  logger.error(
    `Job ${name} (${id}) failed on attempt ${attemptsMade} of ${opts.attempts}: ${error.message}`,
  )
}

export function logWorkerError(logger: Logger, error: Error): void {
  logger.warn(`Queue worker error: ${toErrorReason(error)}`)
}
