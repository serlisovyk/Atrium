import type { INestApplication } from '@nestjs/common'
import { RedisIoAdapter } from '@common/redis'

export function setupSocketAdapter(app: INestApplication): void {
  app.useWebSocketAdapter(new RedisIoAdapter(app))
}
