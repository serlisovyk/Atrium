import type { Redis } from 'ioredis'
import { ADAPTER_KEY_PREFIX } from './redis.constants'

export function ignoreDroppedRejections(client: Redis): void {
  const sendCommand = client.sendCommand.bind(client)

  client.sendCommand = (...args) => {
    const result = sendCommand(...args)

    if (result instanceof Promise) result.catch(() => undefined)

    return result
  }
}

export function toAdapterKey(client: Redis): string {
  return `${ADAPTER_KEY_PREFIX}-db${client.options.db ?? 0}`
}
