import { withDatabaseName } from './database-url'

const REDIS_DATABASE_COUNT = 16

export interface WorkerResources {
  databaseName: string
  databaseUrl: string
  redisUrl: string
}

export function toWorkerDatabaseName(databaseUrl: string, workerId: number): string {
  return `${new URL(databaseUrl).pathname.slice(1)}_w${workerId}`
}

export function toWorkerResources(
  databaseUrl: string,
  redisUrl: string,
  workerId: number,
): WorkerResources {
  if (
    !Number.isInteger(workerId) ||
    workerId < 1 ||
    workerId >= REDIS_DATABASE_COUNT
  ) {
    throw new RangeError(
      `The worker number ${workerId} has no Redis database: use 1 to ${REDIS_DATABASE_COUNT - 1}`,
    )
  }

  const databaseName = toWorkerDatabaseName(databaseUrl, workerId)
  const redis = new URL(redisUrl)

  redis.pathname = `/${workerId}`

  return {
    databaseName,
    databaseUrl: withDatabaseName(databaseUrl, databaseName),
    redisUrl: redis.toString(),
  }
}
