import { ConfigService } from '@nestjs/config'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types'
import { authResponseSchema, type WorkspaceRole } from '@atrium/shared'
import { AppModule } from '@app/module'
import { LOG_STREAM } from '@common/logger'
import { PrismaService } from '@common/prisma'
import { COUNTER_KEY_PREFIX } from '@common/redis'
import { THROTTLER_KEY_PREFIX } from '@common/throttler'
import { setupApp, setupSocketAdapter } from '@shared/setup'
import { createDiscardStream } from './log-capture'
import { withoutQueues } from './queues'
import { createRedisService } from './redis'
import { PASSWORD, REGISTER_PATH, WORKSPACES_PATH } from './requests'

const UNIQUE_SLUG_LENGTH = 8

export interface Session {
  id: string
  token: string
}

export interface Team {
  id: string
  slug: string
  owner: Session
}

export async function resetRateLimits(): Promise<void> {
  const redis = createRedisService(process.env.REDIS_URL ?? '')

  try {
    const keys = await redis.keys(`${COUNTER_KEY_PREFIX}${THROTTLER_KEY_PREFIX}*`)

    if (keys.length > 0) await redis.del(...keys)
  } finally {
    redis.onModuleDestroy()
  }
}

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
    const baseConfig = (await createBuilder({}).compile()).get(ConfigService)

    builder.overrideProvider(ConfigService).useValue({
      get: (key: string): unknown => {
        if (key in config) return config[key]

        return baseConfig.get(key)
      },
    })
  }

  const moduleRef = await builder.compile()

  const app = moduleRef.createNestApplication<NestExpressApplication>()
  app.useLogger(false)
  setupApp(app)
  setupSocketAdapter(app)
  await app.listen(0, '127.0.0.1')

  return { app, prisma: app.get(PrismaService), server: app.getHttpServer() as App }
}

export function createIntegrationHelpers(
  getServer: () => App,
  getPrisma: () => PrismaService,
  emailDomain: string,
) {
  async function registerUser(name = 'Ada Lovelace'): Promise<Session> {
    await resetRateLimits()

    const response = await request(getServer())
      .post(REGISTER_PATH)
      .send({
        email: `${crypto.randomUUID()}${emailDomain}`,
        name,
        password: PASSWORD,
      })

    const { accessToken, user } = authResponseSchema.parse(response.body)

    return { id: user.id, token: accessToken }
  }

  async function createWorkspace(
    { token }: Session,
    name: string,
    slug = `${name.toLowerCase()}-${crypto.randomUUID().slice(0, UNIQUE_SLUG_LENGTH)}`,
  ) {
    const response = await request(getServer())
      .post(WORKSPACES_PATH)
      .set('Authorization', `Bearer ${token}`)
      .send({ name, slug })

    const { workspace } = response.body as { workspace: { id: string } }

    return { id: workspace.id, slug }
  }

  async function createTeam(name = 'Team'): Promise<Team> {
    const owner = await registerUser()

    return { ...(await createWorkspace(owner, name)), owner }
  }

  async function addMember(
    { id }: Pick<Team, 'id'>,
    role: WorkspaceRole,
    name?: string,
  ) {
    const session = await registerUser(name)

    await getPrisma().db.membership.create({
      data: { userId: session.id, workspaceId: id, role },
    })

    return session
  }

  async function deleteTestData() {
    const prisma = getPrisma()

    const memberships = await prisma.db.membership.findMany({
      where: { user: { email: { endsWith: emailDomain } } },
      select: { workspaceId: true },
    })

    await prisma.db.workspace.deleteMany({
      where: { id: { in: memberships.map(({ workspaceId }) => workspaceId) } },
    })
    await prisma.db.user.deleteMany({ where: { email: { endsWith: emailDomain } } })
  }

  return { registerUser, createWorkspace, createTeam, addMember, deleteTestData }
}
