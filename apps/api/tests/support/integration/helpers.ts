import request from 'supertest'
import type { App } from 'supertest/types'
import { authResponseSchema, type WorkspaceRole } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { PASSWORD, USER_NAME } from '@tests/support/constants'
import {
  LOGIN_PATH,
  REGISTER_PATH,
  WORKSPACES_PATH,
} from '@tests/support/paths/auth'
import { resetRedisRateLimits } from './rate-limits'
import type { Session, Team } from './types'

const UNIQUE_SLUG_LENGTH = 8

export function createIntegrationHelpers(
  getServer: () => App,
  getPrisma: () => PrismaService,
  emailDomain: string,
) {
  async function registerUser(name = USER_NAME): Promise<Session> {
    await resetRedisRateLimits()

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

  function uniqueEmail(prefix = 'user') {
    return `${prefix}-${crypto.randomUUID()}${emailDomain}`
  }

  function logIn(email: string, password = PASSWORD) {
    return request(getServer()).post(LOGIN_PATH).send({ email, password })
  }

  async function roleOf(
    { id: workspaceId }: Pick<Team, 'id'>,
    { id: userId }: Session,
  ) {
    const membership = await getPrisma().db.membership.findFirst({
      where: { userId, workspaceId },
    })

    return membership?.role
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

  return {
    registerUser,
    createWorkspace,
    createTeam,
    addMember,
    uniqueEmail,
    logIn,
    roleOf,
    deleteTestData,
  }
}
