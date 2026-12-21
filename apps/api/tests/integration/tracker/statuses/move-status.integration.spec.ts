import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { projectResponseSchema } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import {
  BACKLOG,
  CANCELED,
  DONE,
  IN_PROGRESS,
  statusNamesOf,
  postProject,
  REVIEW,
  statusesOf,
  TODO,
} from '@tests/support/domain/statuses'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'
import type { Session, Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@statuses-move-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let queries: QueryCounter

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
  queries = await startQueryCounter()
})

afterAll(async () => {
  queries.stop()
  await deleteTestData()
  await app.close()
})

const MANY_MOVES_TIMEOUT_MS = 15_000

describe('moving a status on PostgreSQL', () => {
  async function moveAs(
    session: Session,
    team: Pick<Team, 'slug'>,
    id: string | undefined,
    afterId: string | null | undefined,
  ) {
    return api
      .as(session)
      .patch(API_ROUTES.workspace(team.slug).project().statusPosition(String(id)), {
        afterId: afterId ?? null,
      })
  }

  test('moves a status first, in the middle and last, in byte order of the ranks', async () => {
    const team = await createTeam()

    await postProject(api, team.owner, team)

    const [backlog, todo, progress, , done, canceled] = await statusesOf(
      api,
      team.owner,
      API_ROUTES.workspace(team.slug).project().statuses(),
    )

    await moveAs(team.owner, team, canceled?.id, null)
    await moveAs(team.owner, team, backlog?.id, progress?.id)
    await moveAs(team.owner, team, todo?.id, done?.id)

    expect(
      await statusNamesOf(
        api,
        team.owner,
        API_ROUTES.workspace(team.slug).project().statuses(),
      ),
    ).toEqual([CANCELED, IN_PROGRESS, BACKLOG, REVIEW, DONE, TODO])
  })

  test(
    'keeps the order after many moves between the same neighbours',
    async () => {
      const team = await createTeam()

      await postProject(api, team.owner, team)

      const [backlog, todo, progress] = await statusesOf(
        api,
        team.owner,
        API_ROUTES.workspace(team.slug).project().statuses(),
      )

      for (let turn = 0; turn < 40; turn++) {
        await moveAs(team.owner, team, progress?.id, backlog?.id)
        await moveAs(team.owner, team, todo?.id, backlog?.id)
      }

      expect(
        (
          await statusNamesOf(
            api,
            team.owner,
            API_ROUTES.workspace(team.slug).project().statuses(),
          )
        ).slice(0, 3),
      ).toEqual([BACKLOG, TODO, IN_PROGRESS])
    },
    MANY_MOVES_TIMEOUT_MS,
  )

  test('renumbers a project whose neighbours share a rank', async () => {
    const team = await createTeam()

    const createResponse = await postProject(api, team.owner, team)

    const { project } = projectResponseSchema.parse(createResponse.body)

    await prisma.db.status.updateMany({
      where: { projectId: project.id },
      data: { rank: 'V' },
    })

    const before = await statusesOf(
      api,
      team.owner,
      API_ROUTES.workspace(team.slug).project().statuses(),
    )

    const response = await moveAs(team.owner, team, before[5]?.id, before[0]?.id)

    const ranks = await prisma.db.status.findMany({
      where: { projectId: project.id },
      select: { rank: true },
    })

    expect(response.status).toBe(200)
    expect(new Set(ranks.map(({ rank }) => rank)).size).toBe(6)
    expect(
      (
        await statusesOf(
          api,
          team.owner,
          API_ROUTES.workspace(team.slug).project().statuses(),
        )
      ).map(({ id }) => id),
    ).toEqual([
      before[0]?.id,
      before[5]?.id,
      ...before.slice(1, 5).map(({ id }) => id),
    ])
  })

  test('renumbers in the same number of queries whatever the number of statuses', async () => {
    const team = await createTeam()

    const createResponse = await postProject(api, team.owner, team)

    const { project } = projectResponseSchema.parse(createResponse.body)

    async function measureMove() {
      await prisma.db.status.updateMany({
        where: { projectId: project.id },
        data: { rank: 'V' },
      })

      const statuses = await statusesOf(
        api,
        team.owner,
        API_ROUTES.workspace(team.slug).project().statuses(),
      )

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

    await postProject(api, team.owner, team)
    await postProject(api, otherTeam.owner, otherTeam)

    await postProject(api, team.owner, team, { name: 'Other', key: 'OTH' })

    const [mine] = await statusesOf(
      api,
      team.owner,
      API_ROUTES.workspace(team.slug).project().statuses(),
    )
    const [foreign] = await statusesOf(
      api,
      otherTeam.owner,
      API_ROUTES.workspace(otherTeam.slug).project().statuses(),
    )
    const [sibling] = await statusesOf(
      api,
      team.owner,
      API_ROUTES.workspace(team.slug).project('OTH').statuses(),
    )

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
