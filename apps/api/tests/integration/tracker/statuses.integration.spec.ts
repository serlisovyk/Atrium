import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  DEFAULT_LANGUAGE,
  DEFAULT_STATUSES,
  errorResponseSchema,
  projectResponseSchema,
  statusesResponseSchema,
  statusResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { errorCodeOf } from '@tests/support/http/error-code'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const { MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@statuses-integration.test'

const WEBSITE = { name: 'Website', key: PROJECT_KEY }

const MANY_MOVES_TIMEOUT_MS = 15_000

const DEFAULT_SET = DEFAULT_STATUSES[DEFAULT_LANGUAGE]

const BACKLOG: string = DEFAULT_SET[0].name
const TODO: string = DEFAULT_SET[1].name
const IN_PROGRESS: string = DEFAULT_SET[2].name
const REVIEW: string = DEFAULT_SET[3].name
const DONE: string = DEFAULT_SET[4].name
const CANCELED: string = DEFAULT_SET[5].name

const DEFAULT_NAMES = [BACKLOG, TODO, IN_PROGRESS, REVIEW, DONE, CANCELED]

let app: INestApplication
let prisma: PrismaService
let server: App
let queries: QueryCounter

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => server,
    () => prisma,
    EMAIL_DOMAIN,
  )

function projectsPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects${suffix}`
}

function statusesPath(team: Pick<Team, 'slug'>, key = PROJECT_KEY) {
  return projectsPath(team, `/${key}/statuses`)
}

function createProject(
  { token }: Session,
  team: Pick<Team, 'slug'>,
  body: object = WEBSITE,
) {
  return request(server)
    .post(projectsPath(team))
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function getAs({ token }: Session, path: string) {
  return request(server).get(path).set('Authorization', `Bearer ${token}`)
}

async function namesOf(session: Session, path: string) {
  const response = await getAs(session, path)

  return statusesResponseSchema.parse(response.body).statuses.map(({ name }) => name)
}

function writeAs(
  method: 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  return request(server)
    [method](path)
    .set('Authorization', `Bearer ${token}`)
    .send(body)
}

function statusPath(team: Pick<Team, 'slug'>, id: string | undefined) {
  return `${statusesPath(team)}/${id}`
}

async function statusesOf(session: Session, path: string) {
  const response = await getAs(session, path)

  return statusesResponseSchema.parse(response.body).statuses
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
  queries = await startQueryCounter()
})

afterAll(async () => {
  queries.stop()
  await deleteTestData()
  await app.close()
})

describe('the statuses of a project on PostgreSQL', () => {
  test('a new project has the six default statuses in order', async () => {
    const team = await createTeam()

    await createProject(team.owner, team)

    const response = await getAs(team.owner, statusesPath(team))

    const { statuses } = statusesResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(statuses.map(({ name }) => name)).toEqual(DEFAULT_NAMES)
    expect(statuses.map(({ category }) => category)).toEqual([
      'backlog',
      'unstarted',
      'started',
      'started',
      'done',
      'canceled',
    ])
  })

  test('the rank column sorts in byte order, upper case before lower case', async () => {
    const team = await createTeam()

    const created = await createProject(team.owner, team)

    const { project } = projectResponseSchema.parse(created.body)

    await prisma.db.status.deleteMany({ where: { projectId: project.id } })

    await prisma.db.status.createMany({
      data: ['a', 'B', 'V', '5'].map((rank) => ({
        projectId: project.id,
        name: `rank ${rank}`,
        color: 'gray',
        category: 'started',
        rank,
      })),
    })

    expect(await namesOf(team.owner, statusesPath(team))).toEqual([
      'rank 5',
      'rank B',
      'rank V',
      'rank a',
    ])
  })

  test('two equal ranks are ordered by the id', async () => {
    const team = await createTeam()

    const created = await createProject(team.owner, team)

    const { project } = projectResponseSchema.parse(created.body)

    await prisma.db.status.deleteMany({ where: { projectId: project.id } })

    await prisma.db.status.createMany({
      data: [
        { id: '0195d6c0-0000-7000-8000-000000000002', name: 'second' },
        { id: '0195d6c0-0000-7000-8000-000000000001', name: 'first' },
      ].map((status) => ({
        ...status,
        projectId: project.id,
        color: 'gray',
        category: 'started',
        rank: 'V',
      })),
    })

    expect(await namesOf(team.owner, statusesPath(team))).toEqual([
      'first',
      'second',
    ])
  })

  test('copies the statuses of an archived project, in order', async () => {
    const team = await createTeam()

    const source = await createProject(team.owner, team, {
      name: 'Old',
      key: 'OLD',
    })

    const { project } = projectResponseSchema.parse(source.body)

    await prisma.db.status.update({
      where: {
        id: (
          await prisma.db.status.findFirstOrThrow({
            where: { projectId: project.id, name: REVIEW },
          })
        ).id,
      },
      data: { name: 'QA', color: 'pink' },
    })

    await prisma.db.project.update({
      where: { id: project.id },
      data: { archivedAt: new Date() },
    })

    const copied = await createProject(team.owner, team, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    expect(copied.status).toBe(201)
    expect(await namesOf(team.owner, statusesPath(team))).toEqual([
      BACKLOG,
      TODO,
      IN_PROGRESS,
      'QA',
      DONE,
      CANCELED,
    ])
  })

  test('answers 400 and stores no project for the key of a project of another workspace', async () => {
    const first = await createTeam()
    const second = await createTeam()

    await createProject(second.owner, second, { name: 'Old', key: 'OLD' })

    const response = await createProject(first.owner, first, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toEqual({
      copyStatusesFrom: 'INVALID',
    })
    expect(await prisma.db.project.count({ where: { workspaceId: first.id } })).toBe(
      0,
    )
  })

  test('are deleted with their project and with their workspace', async () => {
    const team = await createTeam()
    const otherTeam = await createTeam()

    const created = await createProject(team.owner, team)
    const otherCreated = await createProject(otherTeam.owner, otherTeam)

    const { project } = projectResponseSchema.parse(created.body)
    const { project: otherProject } = projectResponseSchema.parse(otherCreated.body)

    await prisma.db.project.delete({ where: { id: project.id } })
    await prisma.db.workspace.delete({ where: { id: otherTeam.id } })

    expect(await prisma.db.status.count({ where: { projectId: project.id } })).toBe(
      0,
    )
    expect(
      await prisma.db.status.count({ where: { projectId: otherProject.id } }),
    ).toBe(0)
  })

  test('shows a member and a guest added to the project the list, any other guest and a stranger a 404', async () => {
    const team = await createTeam()
    const member = await addMember(team, MEMBER)
    const guest = await addMember(team, GUEST)
    const otherGuest = await addMember(team, GUEST)
    const stranger = await registerUser()

    await createProject(team.owner, team)

    await request(server)
      .post(projectsPath(team, '/WEB/guests'))
      .set('Authorization', `Bearer ${team.owner.token}`)
      .send({ userId: guest.id })

    const memberNames = await namesOf(member, statusesPath(team))
    const guestNames = await namesOf(guest, statusesPath(team))
    const otherGuestResponse = await getAs(otherGuest, statusesPath(team))
    const strangerResponse = await getAs(stranger, statusesPath(team))

    expect(memberNames).toEqual(DEFAULT_NAMES)
    expect(guestNames).toEqual(DEFAULT_NAMES)
    expect(otherGuestResponse.status).toBe(404)
    expect(strangerResponse.status).toBe(404)
  })
})

describe('changing the statuses of a project on PostgreSQL', () => {
  test('adds a status last, renames it and deletes it', async () => {
    const team = await createTeam()

    await createProject(team.owner, team)

    const created = await writeAs('post', team.owner, statusesPath(team), {
      name: 'QA',
      category: 'started',
      color: 'pink',
    })

    const { status } = statusResponseSchema.parse(created.body)

    const renamed = await writeAs('patch', team.owner, statusPath(team, status.id), {
      name: 'Testing',
    })

    expect(created.status).toBe(201)
    expect(renamed.status).toBe(200)
    expect((await namesOf(team.owner, statusesPath(team))).at(-1)).toBe('Testing')

    const deleted = await writeAs('delete', team.owner, statusPath(team, status.id))

    expect(deleted.status).toBe(204)
    expect(await namesOf(team.owner, statusesPath(team))).toEqual(DEFAULT_NAMES)
  })

  test('refuses to delete or reclassify the last done status and the last open one', async () => {
    const team = await createTeam()

    await createProject(team.owner, team)

    const statuses = await statusesOf(team.owner, statusesPath(team))

    const removable = [BACKLOG, TODO, IN_PROGRESS, CANCELED]

    for (const { id } of statuses.filter(({ name }) => removable.includes(name))) {
      await writeAs('delete', team.owner, statusPath(team, id))
    }

    const [review, done] = await statusesOf(team.owner, statusesPath(team))

    const lastOpen = await writeAs(
      'delete',
      team.owner,
      statusPath(team, review?.id),
    )
    const lastDone = await writeAs('delete', team.owner, statusPath(team, done?.id))

    const reclassified = await writeAs(
      'patch',
      team.owner,
      statusPath(team, done?.id),
      {
        category: 'canceled',
      },
    )

    expect(lastOpen.status).toBe(409)
    expect(errorCodeOf(lastOpen)).toBe('STATUS_REQUIRED')
    expect(lastDone.status).toBe(409)
    expect(reclassified.status).toBe(409)
    expect(await namesOf(team.owner, statusesPath(team))).toEqual([REVIEW, DONE])
  })

  test('answers 409 PROJECT_ARCHIVED to every write on an archived project', async () => {
    const team = await createTeam()

    const created = await createProject(team.owner, team)

    const { project } = projectResponseSchema.parse(created.body)

    const [first] = await statusesOf(team.owner, statusesPath(team))

    await prisma.db.project.update({
      where: { id: project.id },
      data: { archivedAt: new Date() },
    })

    const responses = await Promise.all([
      writeAs('post', team.owner, statusesPath(team), {
        name: 'QA',
        category: 'started',
      }),
      writeAs('patch', team.owner, statusPath(team, first?.id), { name: 'X' }),
      writeAs('delete', team.owner, statusPath(team, first?.id)),
    ])

    expect(responses.map(({ status }) => status)).toEqual([409, 409, 409])
    expect(await namesOf(team.owner, statusesPath(team))).toEqual(DEFAULT_NAMES)
  })

  test('answers 404 for a status of another workspace and 403 to a member', async () => {
    const team = await createTeam()
    const otherTeam = await createTeam()
    const member = await addMember(team, MEMBER)

    await createProject(team.owner, team)
    await createProject(otherTeam.owner, otherTeam)

    const [foreign] = await statusesOf(otherTeam.owner, statusesPath(otherTeam))

    const crossed = await writeAs(
      'patch',
      team.owner,
      statusPath(team, foreign?.id),
      {
        name: 'Taken',
      },
    )

    const forbidden = await writeAs('post', member, statusesPath(team), {
      name: 'QA',
      category: 'started',
    })

    expect(crossed.status).toBe(404)
    expect(forbidden.status).toBe(403)
    expect(
      (await statusesOf(otherTeam.owner, statusesPath(otherTeam)))[0]?.name,
    ).toBe(BACKLOG)
  })
})

describe('moving a status on PostgreSQL', () => {
  async function moveAs(
    session: Session,
    team: Pick<Team, 'slug'>,
    id: string | undefined,
    afterId: string | null | undefined,
  ) {
    return writeAs('patch', session, `${statusPath(team, id)}/position`, {
      afterId: afterId ?? null,
    })
  }

  test('moves a status first, in the middle and last, in byte order of the ranks', async () => {
    const team = await createTeam()

    await createProject(team.owner, team)

    const [backlog, todo, progress, , done, canceled] = await statusesOf(
      team.owner,
      statusesPath(team),
    )

    await moveAs(team.owner, team, canceled?.id, null)
    await moveAs(team.owner, team, backlog?.id, progress?.id)
    await moveAs(team.owner, team, todo?.id, done?.id)

    expect(await namesOf(team.owner, statusesPath(team))).toEqual([
      CANCELED,
      IN_PROGRESS,
      BACKLOG,
      REVIEW,
      DONE,
      TODO,
    ])
  })

  test(
    'keeps the order after many moves between the same neighbours',
    async () => {
      const team = await createTeam()

      await createProject(team.owner, team)

      const [backlog, todo, progress] = await statusesOf(
        team.owner,
        statusesPath(team),
      )

      for (let turn = 0; turn < 40; turn++) {
        await moveAs(team.owner, team, progress?.id, backlog?.id)
        await moveAs(team.owner, team, todo?.id, backlog?.id)
      }

      expect((await namesOf(team.owner, statusesPath(team))).slice(0, 3)).toEqual([
        BACKLOG,
        TODO,
        IN_PROGRESS,
      ])
    },
    MANY_MOVES_TIMEOUT_MS,
  )

  test('renumbers a project whose neighbours share a rank', async () => {
    const team = await createTeam()

    const created = await createProject(team.owner, team)

    const { project } = projectResponseSchema.parse(created.body)

    await prisma.db.status.updateMany({
      where: { projectId: project.id },
      data: { rank: 'V' },
    })

    const before = await statusesOf(team.owner, statusesPath(team))

    const response = await moveAs(team.owner, team, before[5]?.id, before[0]?.id)

    const ranks = await prisma.db.status.findMany({
      where: { projectId: project.id },
      select: { rank: true },
    })

    expect(response.status).toBe(200)
    expect(new Set(ranks.map(({ rank }) => rank)).size).toBe(6)
    expect(
      (await statusesOf(team.owner, statusesPath(team))).map(({ id }) => id),
    ).toEqual([
      before[0]?.id,
      before[5]?.id,
      ...before.slice(1, 5).map(({ id }) => id),
    ])
  })

  test('renumbers in the same number of queries whatever the number of statuses', async () => {
    const team = await createTeam()

    const created = await createProject(team.owner, team)

    const { project } = projectResponseSchema.parse(created.body)

    async function measureMove() {
      await prisma.db.status.updateMany({
        where: { projectId: project.id },
        data: { rank: 'V' },
      })

      const statuses = await statusesOf(team.owner, statusesPath(team))

      queries.reset()

      const response = await moveAs(
        team.owner,
        team,
        statuses[0]?.id,
        statuses[1]?.id,
      )

      expect(response.status).toBe(200)

      return queries.count()
    }

    const six = await measureMove()

    await prisma.db.status.createMany({
      data: ['One', 'Two', 'Three', 'Four'].map((name) => ({
        projectId: project.id,
        name,
        color: 'gray' as const,
        category: 'started' as const,
        rank: 'V',
      })),
    })

    expect(await measureMove()).toBe(six)
  })

  test('answers 400 for an afterId of another project and 404 for a status of another workspace', async () => {
    const team = await createTeam()
    const otherTeam = await createTeam()

    await createProject(team.owner, team)
    await createProject(otherTeam.owner, otherTeam)

    await createProject(team.owner, team, { name: 'Other', key: 'OTH' })

    const [mine] = await statusesOf(team.owner, statusesPath(team))
    const [foreign] = await statusesOf(otherTeam.owner, statusesPath(otherTeam))
    const [sibling] = await statusesOf(team.owner, statusesPath(team, 'OTH'))

    const crossedAfter = await moveAs(
      team.owner,
      team,
      mine?.id,
      sibling?.id ?? null,
    )
    const crossedStatus = await moveAs(team.owner, team, foreign?.id, null)

    expect(crossedAfter.status).toBe(400)
    expect(crossedStatus.status).toBe(404)
  })
})
