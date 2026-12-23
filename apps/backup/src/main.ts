import { NestFactory } from '@nestjs/core'
import { PinoLogger } from '@common/logger'
import { AppModule } from './app.module'
import { APP_OPTIONS } from './app.constants'

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, APP_OPTIONS)

  app.useLogger(app.get(PinoLogger))

  app.enableShutdownHooks()
}

function reportStartFailure(error: unknown): void {
  const reason = error instanceof Error ? error.message : String(error)

  process.stderr.write(`Backup failed to start: ${reason}\n`)
  process.exit(1)
}

void bootstrap().catch(reportStartFailure)
