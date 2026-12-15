import { ConfigService } from '@nestjs/config'
import { Test, type TestingModule } from '@nestjs/testing'
import { AppModule } from '@app/module'
import { LOG_STREAM } from '@common/logger'
import { PrismaService } from '@common/prisma'
import { createDiscardStream } from './log-capture'
import { withoutQueues } from './queues'

export const DEMO_EMAIL_DOMAIN = '@demo.test'

export const DEMO_ADMIN_EMAIL = `admin${DEMO_EMAIL_DOMAIN}`

export const DEMO_PASSWORD = 'demo-pass-123'

export const DEMO_SLUG_PREFIX = 'demo-'

export interface DemoExtraData {
  slugs?: string[]
  emails?: string[]
}

const apps: TestingModule[] = []

function createBuilder() {
  return withoutQueues(Test.createTestingModule({ imports: [AppModule] }))
    .overrideProvider(LOG_STREAM)
    .useValue(createDiscardStream())
}

export async function createDemoApp(config: Record<string, unknown> = {}) {
  const baseConfig = (await createBuilder().compile()).get(ConfigService)

  const settings: Record<string, unknown> = {
    'auth.adminEmail': DEMO_ADMIN_EMAIL,
    ...config,
  }

  const moduleRef = await createBuilder()
    .overrideProvider(ConfigService)
    .useValue({
      get: (key: string): unknown =>
        key in settings ? settings[key] : baseConfig.get(key),
    })
    .compile()

  moduleRef.useLogger(false)

  await moduleRef.init()

  apps.push(moduleRef)

  return { app: moduleRef, prisma: moduleRef.get(PrismaService) }
}

export async function closeDemoApps(): Promise<void> {
  await Promise.all(apps.splice(0).map((moduleRef) => moduleRef.close()))
}

export async function deleteDemoData(
  prisma: PrismaService,
  extra: DemoExtraData = {},
): Promise<void> {
  await prisma.db.workspace.deleteMany({
    where: { slug: { in: extra.slugs ?? [] } },
  })
  await prisma.db.workspace.deleteMany({
    where: { slug: { startsWith: DEMO_SLUG_PREFIX } },
  })
  await prisma.db.user.deleteMany({ where: { email: { in: extra.emails ?? [] } } })
  await prisma.db.user.deleteMany({
    where: { email: { endsWith: DEMO_EMAIL_DOMAIN } },
  })
}
