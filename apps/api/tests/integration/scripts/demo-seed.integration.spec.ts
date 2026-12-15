import { ConfigService } from '@nestjs/config'
import { Test, type TestingModule } from '@nestjs/testing'
import { afterAll, afterEach, beforeEach, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import { AppModule } from '@app/module'
import { AuthService } from '@modules/identity/auth'
import { LOG_STREAM } from '@common/logger'
import { PrismaService } from '@common/prisma'
import { formatDemoReport, runDemoSeed } from '@scripts/demo'
import { createDiscardStream } from '../../support/log-capture'

const EMAIL_DOMAIN = '@demo.test'

const ADMIN_EMAIL = `admin${EMAIL_DOMAIN}`

const DEMO_PASSWORD = 'demo-pass-123'

const SLUG_PREFIX = 'demo-'

const OTHER_EMAIL = 'keep@demo-seed-other.test'

const OTHER_SLUG = 'seed-other-workspace'

const PEOPLE_WITH_ADMIN = 27

const PEOPLE_WITHOUT_ADMIN = 22

const apps: TestingModule[] = []

function createBuilder() {
  return Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(LOG_STREAM)
    .useValue(createDiscardStream())
}

async function createDemoApp(config: Record<string, unknown> = {}) {
  const baseConfig = (await createBuilder().compile()).get(ConfigService)

  const settings: Record<string, unknown> = {
    'auth.adminEmail': ADMIN_EMAIL,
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

async function deleteDemoData(prisma: PrismaService) {
  await prisma.db.workspace.deleteMany({
    where: { slug: { in: [OTHER_SLUG] } },
  })
  await prisma.db.workspace.deleteMany({
    where: { slug: { startsWith: SLUG_PREFIX } },
  })
  await prisma.db.user.deleteMany({ where: { email: OTHER_EMAIL } })
  await prisma.db.user.deleteMany({ where: { email: { endsWith: EMAIL_DOMAIN } } })
}

async function createOtherData(prisma: PrismaService) {
  const other = await prisma.db.user.create({
    data: { email: OTHER_EMAIL, name: 'Keep Me', passwordHash: 'hash' },
  })

  await prisma.db.workspace.create({
    data: {
      name: 'Other',
      slug: OTHER_SLUG,
      memberships: { create: { userId: other.id, role: 'owner' } },
    },
  })
}

function countDemo(prisma: PrismaService) {
  return Promise.all([
    prisma.db.user.count({ where: { email: { endsWith: EMAIL_DOMAIN } } }),
    prisma.db.workspace.count({ where: { slug: { startsWith: SLUG_PREFIX } } }),
    prisma.db.membership.count({
      where: { user: { email: { endsWith: EMAIL_DOMAIN } } },
    }),
    prisma.db.invite.count({
      where: { createdBy: { email: { endsWith: EMAIL_DOMAIN } } },
    }),
  ])
}

async function listEventTypes(prisma: PrismaService, workspaceSlug: string) {
  const workspace = await prisma.db.workspace.findUniqueOrThrow({
    where: { slug: workspaceSlug },
  })

  const events = await prisma.db.auditEvent.findMany({
    where: { workspaceId: workspace.id },
    select: { type: true },
  })

  return events.map(({ type }) => type)
}

async function listAccountEventTypes(prisma: PrismaService) {
  const users = await prisma.db.user.findMany({
    where: { email: { endsWith: EMAIL_DOMAIN } },
    select: { id: true },
  })

  const events = await prisma.db.auditEvent.findMany({
    where: { workspaceId: null, targetId: { in: users.map(({ id }) => id) } },
    select: { type: true },
  })

  return events.map(({ type }) => type)
}

function countOf(types: string[], type: string) {
  return types.filter((candidate) => candidate === type).length
}

beforeEach(async () => {
  const { prisma } = await createDemoApp()

  await deleteDemoData(prisma)
})

afterAll(async () => {
  const { prisma } = await createDemoApp()

  await deleteDemoData(prisma)

  await Promise.all(apps.splice(0).map((moduleRef) => moduleRef.close()))
})

afterEach(async () => {
  await Promise.all(apps.splice(0).map((moduleRef) => moduleRef.close()))
})

describe('the demo seed', () => {
  test('creates the people, workspaces, roles and invites of the story on an empty database', async () => {
    const { app, prisma } = await createDemoApp()

    const result = await runDemoSeed(app, { isReset: false })

    expect(result.status).toBe('created')
    expect(await countDemo(prisma)).toEqual([PEOPLE_WITH_ADMIN, 2, 19, 9])

    const roles = await prisma.db.membership.findMany({
      where: { workspace: { slug: 'demo-zerno' } },
      select: { role: true },
    })

    expect(roles.map(({ role }) => role).toSorted()).toEqual([
      'admin',
      'admin',
      'guest',
      'member',
      'member',
      'member',
      'owner',
    ])
  })

  test('names the workspace and every account as test data', async () => {
    const { app, prisma } = await createDemoApp()

    await runDemoSeed(app, { isReset: false })

    const studio = await prisma.db.workspace.findUniqueOrThrow({
      where: { slug: 'demo-zerno' },
    })

    const olena = await prisma.db.user.findUniqueOrThrow({
      where: { email: `olena${EMAIL_DOMAIN}` },
    })

    expect(studio.name).toContain('Демо')
    expect(olena.name).toBe('Олена Мельник')
  })

  test('writes the journal of the workspace through the services', async () => {
    const { app, prisma } = await createDemoApp()

    await runDemoSeed(app, { isReset: false })

    const types = await listEventTypes(prisma, 'demo-zerno')

    expect(countOf(types, AUDIT_EVENT_TYPE.WORKSPACE_CREATED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.WORKSPACE_RENAMED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.WORKSPACE_SLUG_CHANGED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.OWNERSHIP_TRANSFERRED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED)).toBe(3)
    expect(countOf(types, AUDIT_EVENT_TYPE.MEMBER_REMOVED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.MEMBER_LEFT)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.INVITE_REVOKED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.INVITE_CREATED)).toBe(6)
    expect(countOf(types, AUDIT_EVENT_TYPE.INVITE_USED)).toBe(8)
  })

  test('writes the account events of the admin', async () => {
    const { app, prisma } = await createDemoApp()

    await runDemoSeed(app, { isReset: false })

    const types = await listAccountEventTypes(prisma)

    expect(countOf(types, AUDIT_EVENT_TYPE.ACCOUNT_BANNED)).toBe(2)
    expect(countOf(types, AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.RESET_LINK_CREATED)).toBe(2)
    expect(countOf(types, AUDIT_EVENT_TYPE.PASSWORD_RESET)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.PASSWORD_CHANGED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.LOGGED_OUT_EVERYWHERE)).toBe(1)
  })

  test('leaves an invite of every kind, the expired one in the past', async () => {
    const { app, prisma } = await createDemoApp()

    await runDemoSeed(app, { isReset: false })

    const invites = await prisma.db.invite.findMany({
      where: { workspace: { slug: 'demo-zerno' } },
    })

    const now = new Date()

    const revoked = invites.filter(({ revokedAt }) => revokedAt !== null)

    const expired = invites.filter(({ expiresAt }) => expiresAt < now)

    const exhausted = invites.filter(
      ({ maxUses, usedCount }) => maxUses !== null && usedCount >= maxUses,
    )

    const multiUse = invites.filter(({ maxUses }) => maxUses === null)

    expect([
      revoked.length,
      expired.length,
      exhausted.length,
      multiUse.length,
    ]).toEqual([1, 1, 2, 1])
    expect(multiUse[0]?.usedCount).toBe(6)
    expect(expired[0]?.createdAt.getTime()).toBeLessThan(now.getTime())
  })

  test('lets the people log in with the demo password and refuses the banned one', async () => {
    const { app } = await createDemoApp()

    await runDemoSeed(app, { isReset: false })

    const authService = app.get(AuthService, { strict: false })

    const login = (local: string) =>
      authService.login({
        email: `${local}${EMAIL_DOMAIN}`,
        password: DEMO_PASSWORD,
      })

    await expect(login('olena')).resolves.toHaveProperty('accessToken')
    await expect(login('viktoriia')).resolves.toHaveProperty('accessToken')
    await expect(login('lesia')).resolves.toHaveProperty('accessToken')
    await expect(login('ihor')).resolves.toHaveProperty('accessToken')
    await expect(login('boris')).rejects.toThrow()
  })

  test('prints the logins and the password at the end', async () => {
    const { app } = await createDemoApp()

    const result = await runDemoSeed(app, { isReset: false })

    const report = formatDemoReport(result)

    expect(report).toContain(DEMO_PASSWORD)
    expect(report).toContain(`olena${EMAIL_DOMAIN}`)
    expect(report).toContain(ADMIN_EMAIL)
    expect(report).toContain('/invite/')
  })

  test('changes nothing when the demo exists and no reset is asked', async () => {
    const { app, prisma } = await createDemoApp()

    await runDemoSeed(app, { isReset: false })

    const before = await countDemo(prisma)

    const olena = await prisma.db.user.findUniqueOrThrow({
      where: { email: `olena${EMAIL_DOMAIN}` },
    })

    const result = await runDemoSeed(app, { isReset: false })

    const olenaAfter = await prisma.db.user.findUniqueOrThrow({
      where: { email: `olena${EMAIL_DOMAIN}` },
    })

    expect(result.status).toBe('exists')
    expect(await countDemo(prisma)).toEqual(before)
    expect(olenaAfter.id).toBe(olena.id)
    expect(formatDemoReport(result)).toContain('--reset')
  })

  test('recreates the demo with a reset and keeps what is not demo', async () => {
    const { app, prisma } = await createDemoApp()

    await runDemoSeed(app, { isReset: false })

    const olena = await prisma.db.user.findUniqueOrThrow({
      where: { email: `olena${EMAIL_DOMAIN}` },
    })

    await createOtherData(prisma)

    const result = await runDemoSeed(app, { isReset: true })

    const olenaAfter = await prisma.db.user.findUniqueOrThrow({
      where: { email: `olena${EMAIL_DOMAIN}` },
    })

    expect(result.status).toBe('created')
    expect(await countDemo(prisma)).toEqual([PEOPLE_WITH_ADMIN, 2, 19, 9])
    expect(olenaAfter.id).not.toBe(olena.id)
    expect(await prisma.db.user.count({ where: { email: OTHER_EMAIL } })).toBe(1)
    expect(await prisma.db.workspace.count({ where: { slug: OTHER_SLUG } })).toBe(1)
  })

  test('refuses to run with NODE_ENV=production and touches nothing', async () => {
    const { app, prisma } = await createDemoApp({ 'app.isProduction': true })

    await expect(runDemoSeed(app, { isReset: true })).rejects.toThrow(/production/)
    expect(await countDemo(prisma)).toEqual([0, 0, 0, 0])
  })

  test('skips the admin scenarios and says how to enable them when ADMIN_EMAIL is not on the demo domain', async () => {
    const { app, prisma } = await createDemoApp({
      'auth.adminEmail': 'boss@example.com',
    })

    const result = await runDemoSeed(app, { isReset: false })

    expect(
      await prisma.db.user.count({ where: { email: { endsWith: EMAIL_DOMAIN } } }),
    ).toBe(PEOPLE_WITHOUT_ADMIN)
    expect(
      await prisma.db.user.count({ where: { email: 'boss@example.com' } }),
    ).toBe(0)
    expect(
      await prisma.db.user.count({
        where: { bannedAt: { not: null }, email: { endsWith: EMAIL_DOMAIN } },
      }),
    ).toBe(0)
    expect(formatDemoReport(result)).toContain(`ADMIN_EMAIL=${ADMIN_EMAIL}`)
  })
})
