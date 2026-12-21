import { JwtService } from '@nestjs/jwt'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test } from '@nestjs/testing'
import { AppModule } from '@app/module'
import { LOG_STREAM } from '@common/logger'
import { PrismaService } from '@common/prisma'
import { setupApp, setupSocketAdapter } from '@shared/setup'
import { readHttpServer } from '@tests/support/app/read-http-server'
import { createApiClient } from '@tests/support/http/api-client'
import { createDiscardStream } from './log-capture'
import { overrideConfig } from './override-config'
import { withoutQueues } from './queues'

interface IntegrationAppOptions {
  hasQueues?: boolean
}

function createBuilder({ hasQueues = false }: IntegrationAppOptions) {
  const builder = Test.createTestingModule({ imports: [AppModule] })

  return (hasQueues ? builder : withoutQueues(builder))
    .overrideProvider(LOG_STREAM)
    .useValue(createDiscardStream())
}

export async function createIntegrationApp(
  config: Record<string, unknown> = {},
  options: IntegrationAppOptions = {},
) {
  const builder = createBuilder(options)

  if (Object.keys(config).length > 0) {
    await overrideConfig(builder, createBuilder({}), config)
  }

  const moduleRef = await builder.compile()

  const app = moduleRef.createNestApplication<NestExpressApplication>()
  app.useLogger(false)
  setupApp(app)
  setupSocketAdapter(app)
  await app.listen(0, '127.0.0.1')

  const server = readHttpServer(app)

  return {
    app,
    prisma: app.get(PrismaService),
    server,
    api: createApiClient(server, app.get(JwtService, { strict: false })),
  }
}
