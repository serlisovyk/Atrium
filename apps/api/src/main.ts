import { NestFactory } from '@nestjs/core'
import { getEnv } from '@common/config'
import { RedisIoAdapter } from '@modules/realtime'
import { setupApp } from '@shared/setup'
import { AppModule } from './app.module'

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule)

  const configService = setupApp(app)

  app.useWebSocketAdapter(new RedisIoAdapter(app))

  const port = getEnv(configService, 'app.port')

  await app.listen(port)
}

void bootstrap()
