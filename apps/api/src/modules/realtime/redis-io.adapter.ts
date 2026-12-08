import { Logger, type INestApplicationContext } from '@nestjs/common'
import { IoAdapter } from '@nestjs/platform-socket.io'
import { createAdapter } from '@socket.io/redis-adapter'
import type { Redis } from 'ioredis'
import type { Server, ServerOptions } from 'socket.io'
import { RedisService } from '@common/redis'
import { ADAPTER_CLIENT_OPTIONS } from './realtime.constants'

// The adapter sends its (p)subscribe commands and drops the promises, so one that is rejected (the
// client is closed while Redis is down) would be an unhandled rejection that ends the process.
function ignoreDroppedRejections(client: Redis): void {
  const sendCommand = client.sendCommand.bind(client)

  client.sendCommand = (...args) => {
    const result = sendCommand(...args)

    if (result instanceof Promise) result.catch(() => undefined)

    return result
  }
}

export class RedisIoAdapter extends IoAdapter {
  private readonly redisLogger = new Logger(RedisIoAdapter.name)

  private readonly publisher: Redis

  private readonly subscriber: Redis

  constructor(app: INestApplicationContext) {
    super(app)

    this.publisher = app.get(RedisService).duplicate(ADAPTER_CLIENT_OPTIONS)
    this.subscriber = this.publisher.duplicate()

    for (const client of [this.publisher, this.subscriber]) {
      ignoreDroppedRejections(client)

      client.on('error', (error: Error) => {
        this.redisLogger.warn(`Redis error: ${error.message || error.name}`)
      })
    }
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options) as Server

    server.adapter(createAdapter(this.publisher, this.subscriber))

    return server
  }

  override async close(server: Server): Promise<void> {
    await super.close(server)

    this.publisher.disconnect()
    this.subscriber.disconnect()
  }
}
