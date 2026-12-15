import { NestApplicationContextOptions } from '@nestjs/common/interfaces/nest-application-context-options.interface'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { getEnv } from '@common/config'
import { PinoLogger } from '@common/logger'
import { setupApp, setupSocketAdapter } from '@shared/setup'
import { AppModule } from './app.module'

async function bootstrap(): Promise<void> {
  const options = Object.assign(new NestApplicationContextOptions(), {
    bufferLogs: true,
  })

  const app = await NestFactory.create<NestExpressApplication>(AppModule, options)

  app.useLogger(app.get(PinoLogger))

  const configService = setupApp(app)

  setupSocketAdapter(app)

  const port = getEnv(configService, 'app.port')

  await app.listen(port)
}

void bootstrap()
