import { Logger } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { getEnv } from '@common/config'
import { setupApp } from '@shared/setup'
import { AppModule } from './app.module'

const logger = new Logger('Bootstrap')

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule)

  const configService = setupApp(app)

  const port = getEnv(configService, 'app.PORT')

  await app.listen(port)
}

bootstrap().catch((error: unknown) => {
  logger.error('Application failed to start', error)
  process.exit(1)
})
