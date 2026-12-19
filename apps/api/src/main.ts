import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { getConfigService, getEnv } from '@common/config'
import { PinoLogger } from '@common/logger'
import { APP_OPTIONS } from '@shared/constants'
import { setupApp, setupSocketAdapter } from '@shared/setup'
import { AppModule } from './app.module'

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    APP_OPTIONS,
  )

  app.useLogger(app.get(PinoLogger))

  setupApp(app)

  setupSocketAdapter(app)

  const port = getEnv(getConfigService(app), 'app.port')

  await app.listen(port)
}

void bootstrap()
