import { Logger, type INestApplicationContext } from '@nestjs/common'
import { IoAdapter } from '@nestjs/platform-socket.io'
import { createAdapter } from '@socket.io/redis-adapter'
import type { Redis } from 'ioredis'
import { Server, type ServerOptions } from 'socket.io'
import { toErrorReason } from '@shared/utils'
import { RedisService } from './redis.service'
import { ignoreDroppedRejections, toAdapterKey } from './redis.utils'
import { ADAPTER_CLIENT_OPTIONS } from './redis.constants'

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
        this.redisLogger.warn(`Redis error: ${toErrorReason(error)}`)
      })
    }
  }

  override createIOServer(port: number, options?: ServerOptions) {
    const server: unknown = super.createIOServer(port, options)

    if (!(server instanceof Server)) {
      throw new TypeError('The Socket.IO server was not created')
    }

    server.adapter(
      createAdapter(this.publisher, this.subscriber, {
        key: toAdapterKey(this.publisher),
      }),
    )

    return server
  }

  override async close(server: Server): Promise<void> {
    await super.close(server)

    this.publisher.disconnect()
    this.subscriber.disconnect()
  }
}
