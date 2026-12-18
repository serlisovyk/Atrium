import type { TestingModule } from '@nestjs/testing'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import { AuthService } from '@modules/identity/auth'
import type { PrismaService } from '@common/prisma'
import { formatDemoReport, runDemoSeed } from '@scripts/demo'
import {
  closeDemoApps,
  createDemoApp,
  deleteDemoData as deleteDemoRows,
  DEMO_ADMIN_EMAIL as ADMIN_EMAIL,
  DEMO_EMAIL_DOMAIN as EMAIL_DOMAIN,
  DEMO_PASSWORD,
  DEMO_SLUG_PREFIX as SLUG_PREFIX,
} from '../../support/demo-app'

const SEED_TIMEOUT_MS = 180_000

const PROJECTS = 5

const PEOPLE_WITH_ADMIN = 27

const PEOPLE_WITHOUT_ADMIN = 22

const OTHER_EMAIL = 'keep@demo-seed-other.test'

const OTHER_SLUG = 'seed-other-workspace'

let app: TestingModule

let prisma: PrismaService

let result: Awaited<ReturnType<typeof runDemoSeed>>

function deleteDemoData(prisma: PrismaService) {
  return deleteDemoRows(prisma, { slugs: [OTHER_SLUG], emails: [OTHER_EMAIL] })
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

function countProjects(prisma: PrismaService) {
  return prisma.db.project.count({
    where: { workspace: { slug: { startsWith: SLUG_PREFIX } } },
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

beforeAll(async () => {
  const demo = await createDemoApp({}, { hasQueues: true })

  app = demo.app

  prisma = demo.prisma

  await deleteDemoData(prisma)

  result = await runDemoSeed(app, { isReset: false })
}, SEED_TIMEOUT_MS)

afterAll(async () => {
  await deleteDemoData(prisma)

  await closeDemoApps()
})

describe('the demo seed', () => {
  test('creates the people, workspaces, roles and invites of the story on an empty database', async () => {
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

  test('leaves a few notifications of one task for its people: three unread and one read for the owner, one of them a mention, no flood of the story', async () => {
    const olena = await prisma.db.user.findUniqueOrThrow({
      where: { email: `olena${EMAIL_DOMAIN}` },
    })

    const andrii = await prisma.db.user.findUniqueOrThrow({
      where: { email: `andrii${EMAIL_DOMAIN}` },
    })

    const taras = await prisma.db.user.findUniqueOrThrow({
      where: { email: `taras${EMAIL_DOMAIN}` },
    })

    const summarize = async (userId: string) => {
      const rows = await prisma.db.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'asc' },
        select: { type: true, readAt: true, data: true, taskId: true },
      })

      return rows.map(({ type, readAt, data, taskId }) => ({
        type,
        isRead: readAt !== null,
        data,
        taskId,
      }))
    }

    const forOlena = await summarize(olena.id)

    expect(forOlena.map(({ type, isRead }) => [type, isRead])).toEqual([
      ['task_assigned', true],
      ['task_commented', false],
      ['comment_mention', false],
      ['task_status_changed', false],
    ])
    expect(forOlena[1]?.data).toMatchObject({ count: 2 })
    expect(forOlena[2]?.data).toMatchObject({ count: 1 })
    expect(new Set(forOlena.map(({ taskId }) => taskId)).size).toBe(1)
    expect((await summarize(andrii.id)).map(({ type }) => type)).toEqual([
      'task_commented',
      'task_status_changed',
    ])
    expect((await summarize(taras.id)).map(({ type }) => type)).toEqual([
      'task_status_changed',
    ])
    expect(
      await prisma.db.notification.count({
        where: { workspace: { slug: { startsWith: SLUG_PREFIX } } },
      }),
    ).toBe(7)
  })

  test('names the workspace and every account as test data', async () => {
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
    const types = await listAccountEventTypes(prisma)

    expect(countOf(types, AUDIT_EVENT_TYPE.ACCOUNT_BANNED)).toBe(2)
    expect(countOf(types, AUDIT_EVENT_TYPE.ACCOUNT_UNBANNED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.RESET_LINK_CREATED)).toBe(2)
    expect(countOf(types, AUDIT_EVENT_TYPE.PASSWORD_RESET)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.PASSWORD_CHANGED)).toBe(1)
    expect(countOf(types, AUDIT_EVENT_TYPE.LOGGED_OUT_EVERYWHERE)).toBe(1)
  })

  test('leaves an invite of every kind, the expired one in the past', async () => {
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

  test('prints the logins and the password at the end', () => {
    const report = formatDemoReport(result)

    expect(report).toContain(DEMO_PASSWORD)
    expect(report).toContain(`olena${EMAIL_DOMAIN}`)
    expect(report).toContain(ADMIN_EMAIL)
    expect(report).toContain('/invite/')
  })

  test('changes nothing when the demo exists and no reset is asked', async () => {
    const before = await countDemo(prisma)

    const olena = await prisma.db.user.findUniqueOrThrow({
      where: { email: `olena${EMAIL_DOMAIN}` },
    })

    const second = await runDemoSeed(app, { isReset: false })

    const olenaAfter = await prisma.db.user.findUniqueOrThrow({
      where: { email: `olena${EMAIL_DOMAIN}` },
    })

    expect(second.status).toBe('exists')
    expect(await countDemo(prisma)).toEqual(before)
    expect(await countProjects(prisma)).toBe(PROJECTS)
    expect(olenaAfter.id).toBe(olena.id)
    expect(formatDemoReport(second)).toContain('--reset')
  })

  test('refuses to run with NODE_ENV=production and touches nothing', async () => {
    const before = await countDemo(prisma)

    const production = await createDemoApp({ 'app.isProduction': true })

    await expect(runDemoSeed(production.app, { isReset: true })).rejects.toThrow(
      /production/,
    )
    expect(await countDemo(prisma)).toEqual(before)
  })

  test(
    'recreates the demo with a reset, the projects included, and keeps what is not demo',
    async () => {
      const olena = await prisma.db.user.findUniqueOrThrow({
        where: { email: `olena${EMAIL_DOMAIN}` },
      })

      const projects = await prisma.db.project.findMany({
        where: { workspace: { slug: { startsWith: SLUG_PREFIX } } },
        select: { id: true },
      })

      await createOtherData(prisma)

      const recreated = await runDemoSeed(app, { isReset: true })

      const olenaAfter = await prisma.db.user.findUniqueOrThrow({
        where: { email: `olena${EMAIL_DOMAIN}` },
      })

      const projectsAfter = await prisma.db.project.findMany({
        where: { workspace: { slug: { startsWith: SLUG_PREFIX } } },
        select: { id: true },
      })

      const oldIds = new Set(projects.map(({ id }) => id))

      expect(recreated.status).toBe('created')
      expect(await countDemo(prisma)).toEqual([PEOPLE_WITH_ADMIN, 2, 19, 9])
      expect(
        await prisma.db.notification.count({
          where: { workspace: { slug: { startsWith: SLUG_PREFIX } } },
        }),
      ).toBe(7)
      expect(olenaAfter.id).not.toBe(olena.id)
      expect(projects).toHaveLength(PROJECTS)
      expect(projectsAfter).toHaveLength(PROJECTS)
      expect(projectsAfter.some(({ id }) => oldIds.has(id))).toBe(false)
      expect(await prisma.db.user.count({ where: { email: OTHER_EMAIL } })).toBe(1)
      expect(await prisma.db.workspace.count({ where: { slug: OTHER_SLUG } })).toBe(
        1,
      )
    },
    SEED_TIMEOUT_MS,
  )

  test(
    'skips the admin scenarios and says how to enable them when ADMIN_EMAIL is not on the demo domain',
    async () => {
      await deleteDemoData(prisma)

      const withoutAdmin = await createDemoApp({
        'auth.adminEmail': 'boss@example.com',
      })

      const created = await runDemoSeed(withoutAdmin.app, { isReset: false })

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
      expect(formatDemoReport(created)).toContain(`ADMIN_EMAIL=${ADMIN_EMAIL}`)
    },
    SEED_TIMEOUT_MS,
  )
})
