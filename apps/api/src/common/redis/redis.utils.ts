import type { Redis } from 'ioredis'

export function ignoreDroppedRejections(client: Redis): void {
  const sendCommand = client.sendCommand.bind(client)

  client.sendCommand = (...args) => {
    const result = sendCommand(...args)

    if (result instanceof Promise) result.catch(() => undefined)

    return result
  }
}
