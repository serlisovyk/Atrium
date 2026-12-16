import { ConfigService } from '@nestjs/config'
import { Test, type TestingModule } from '@nestjs/testing'
import { AppModule } from '@app/module'
import { LOG_STREAM } from '@common/logger'
import { PrismaService } from '@common/prisma'
import { createDiscardStream } from './log-capture'
import { withoutQueues } from './queues'
import { createRedisService } from './redis'

export const DEMO_EMAIL_DOMAIN = '@demo.test'

export const DEMO_ADMIN_EMAIL = `admin${DEMO_EMAIL_DOMAIN}`

export const DEMO_PASSWORD = 'demo-pass-123'

export const DEMO_SLUG_PREFIX = 'demo-'

export interface DemoExtraData {
  slugs?: string[]
  emails?: string[]
}

const apps: TestingModule[] = []

const queuePrefixes: string[] = []

interface DemoAppOptions {
  hasQueues?: boolean
}

function createBuilder({ hasQueues = false }: DemoAppOptions = {}) {
  const builder = Test.createTestingModule({ imports: [AppModule] })

  return (hasQueues ? builder : withoutQueues(builder))
    .overrideProvider(LOG_STREAM)
    .useValue(createDiscardStream())
}

export async function createDemoApp(
  config: Record<string, unknown> = {},
  options: DemoAppOptions = {},
) {
  const baseConfig = (await createBuilder().compile()).get(ConfigService)

  const settings: Record<string, unknown> = {
    'auth.adminEmail': DEMO_ADMIN_EMAIL,
    ...config,
  }

  if (options.hasQueues) {
    const prefix = `atrium-test-${crypto.randomUUID()}`

    queuePrefixes.push(prefix)
    settings['queue.prefix'] = prefix
  }

  const moduleRef = await createBuilder(options)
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

async function deleteQueueKeys(prefixes: string[]): Promise<void> {
  const redis = createRedisService(process.env.REDIS_URL ?? '')

  try {
    for (const prefix of prefixes) {
      const keys = await redis.keys(`${prefix}:*`)

      if (keys.length > 0) await redis.del(...keys)
    }
  } finally {
    redis.onModuleDestroy()
  }
}

export async function closeDemoApps(): Promise<void> {
  await Promise.all(apps.splice(0).map((moduleRef) => moduleRef.close()))
  await deleteQueueKeys(queuePrefixes.splice(0))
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
