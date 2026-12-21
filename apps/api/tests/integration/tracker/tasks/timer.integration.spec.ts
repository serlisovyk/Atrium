import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  startTimerResponseSchema,
  stopTimerResponseSchema,
  timerResponseSchema,
  timeEntriesResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@task-timer-integration.test'

const DAY = '2026-12-11'

const MINUTE_MS = 60_000

let app: INestApplication
let prisma: PrismaService
let api: ApiClient
let queries: QueryCounter

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

async function createScene() {
  const team = await createTeam('Team')

  await createProject(api, team, PROJECT_KEY, { name: 'Website' })

  return {
    team,
    first: await createTask(api, team, team.owner, { title: 'First' }),
    second: await createTask(api, team, team.owner, { title: 'Second' }),
  }
}

function startOn(team: Team, session: Session, number: number) {
  return api
    .as(session)
    .post(API_ROUTES.workspace(team.slug).project().task(number).timer, {
      date: DAY,
    })
}

async function backdate(session: Session, minutes: number) {
  await prisma.db.taskTimer.update({
    where: { userId: session.id },
    data: { startedAt: new Date(Date.now() - minutes * MINUTE_MS - 5000) },
  })
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
  queries = await startQueryCounter()
})

afterAll(async () => {
  queries.stop()
  await deleteTestData()
  await app.close()
})

describe('the timer of a task on PostgreSQL', () => {
  test('a timer on one task, five minutes later on another: the first task has a 5 minute entry and the timer runs on the second', async () => {
    const { team, first, second } = await createScene()

    const member = await addMember(team, MEMBER)

    const started = await startOn(team, member, first.number)

    expect(started.status).toBe(200)
    expect(startTimerResponseSchema.parse(started.body).entry).toBeNull()

    await backdate(member, 5)

    const switched = await startOn(team, member, second.number)

    const { timer, entry } = startTimerResponseSchema.parse(switched.body)

    expect(timer.task).toMatchObject({
      id: second.id,
      projectKey: PROJECT_KEY,
      workspaceSlug: team.slug,
    })
    expect(entry).toMatchObject({
      taskId: first.id,
      minutes: 5,
      date: DAY,
      author: { id: member.id },
    })

    const current = await api.as(member).get(API_ROUTES.timer.current)

    expect(timerResponseSchema.parse(current.body).timer?.id).toBe(timer.id)

    const entries = await api
      .as(member)
      .get(
        API_ROUTES.workspace(team.slug).project().task(first.number).timeEntries(),
      )

    expect(timeEntriesResponseSchema.parse(entries.body).entries).toHaveLength(1)
    expect(
      (
        await api
          .as(member)
          .get(API_ROUTES.workspace(team.slug).project().task(first.number).root)
      ).body,
    ).toMatchObject({ task: { spentMinutes: 5 } })
  })

  test('stops the timer into an entry, and a second stop answers 404', async () => {
    const { team, first } = await createScene()

    await startOn(team, team.owner, first.number)
    await backdate(team.owner, 90)

    const stopped = await api.as(team.owner).post(API_ROUTES.timer.stop)

    expect(stopTimerResponseSchema.parse(stopped.body).entry).toMatchObject({
      taskId: first.id,
      minutes: 90,
    })
    expect((await api.as(team.owner).post(API_ROUTES.timer.stop)).status).toBe(404)
    expect((await api.as(team.owner).get(API_ROUTES.timer.current)).body).toEqual({
      timer: null,
    })
  })

  test('two starts at once by one person never give a 500 and leave one timer', async () => {
    const { team, first, second } = await createScene()

    const responses = await Promise.all([
      startOn(team, team.owner, first.number),
      startOn(team, team.owner, second.number),
    ])

    expect(responses.map(({ status }) => status)).toEqual([200, 200])
    expect(
      await prisma.db.taskTimer.count({ where: { userId: team.owner.id } }),
    ).toBe(1)
  })

  test('two starts at once on the same task answer 200 with the same timer', async () => {
    const { team, first } = await createScene()

    const responses = await Promise.all([
      startOn(team, team.owner, first.number),
      startOn(team, team.owner, first.number),
    ])

    const ids = responses.map(
      ({ body }) => startTimerResponseSchema.parse(body).timer.id,
    )

    expect(responses.map(({ status }) => status)).toEqual([200, 200])
    expect(ids[0]).toBe(ids[1])
  })

  test('answers 404 to another workspace, and never shows the timer of one person to another', async () => {
    const { team, first } = await createScene()

    await startOn(team, team.owner, first.number)

    const other = await createTeam('Other')

    const foreign = await startOn(team, other.owner, first.number)
    const read = await api.as(other.owner).get(API_ROUTES.timer.current)

    expect(foreign.status).toBe(404)
    expect(read.body).toEqual({ timer: null })
    expect(await prisma.db.taskTimer.count({ where: { taskId: first.id } })).toBe(1)
  })

  test('archiving the project saves the timers that run in it as entries', async () => {
    const { team, first } = await createScene()

    const member = await addMember(team, MEMBER)

    await startOn(team, member, first.number)
    await backdate(member, 12)

    const response = await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project(PROJECT_KEY).archive)

    expect(response.status).toBe(200)
    expect(await prisma.db.taskTimer.count({ where: { taskId: first.id } })).toBe(0)
    expect(
      await prisma.db.timeEntry.findMany({ where: { taskId: first.id } }),
    ).toMatchObject([{ authorId: member.id, minutes: 12 }])
  })

  test('archiving saves the timers in the same number of queries whatever their number', async () => {
    async function archiveWithTimers(minutes: number[]) {
      const { team, first } = await createScene()

      for (const age of minutes) {
        const member = await addMember(team, MEMBER)

        await startOn(team, member, first.number)
        await backdate(member, age)
      }

      queries.reset()

      const response = await api
        .as(team.owner)
        .post(API_ROUTES.workspace(team.slug).project(PROJECT_KEY).archive)

      expect(response.status).toBe(200)

      return { count: queries.count(), taskId: first.id }
    }

    const one = await archiveWithTimers([7])

    const four = await archiveWithTimers([7, 8, 9, 0])

    const entries = await prisma.db.timeEntry.findMany({
      where: { taskId: four.taskId },
      select: { minutes: true },
    })

    expect(entries.map(({ minutes }) => minutes).toSorted()).toEqual([7, 8, 9])
    expect(four.count).toBe(one.count)
    expect(await prisma.db.taskTimer.count({ where: { taskId: four.taskId } })).toBe(
      0,
    )
  })

  test('removing a member saves their timer', async () => {
    const { team, first } = await createScene()

    const member = await addMember(team, MEMBER)

    await startOn(team, member, first.number)
    await backdate(member, 3)

    const response = await api
      .as(team.owner)
      .delete(API_ROUTES.workspace(team.slug).members(member.id))

    expect(response.status).toBe(204)
    expect(await prisma.db.taskTimer.count({ where: { userId: member.id } })).toBe(0)
    expect(
      await prisma.db.timeEntry.findMany({ where: { taskId: first.id } }),
    ).toMatchObject([{ authorId: member.id, minutes: 3 }])
  })

  test('answers 409 for an archived project and keeps the project readable', async () => {
    const { team, first } = await createScene()

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project(PROJECT_KEY).archive)

    const response = await startOn(team, team.owner, first.number)

    expect(response.status).toBe(409)
    expect(
      projectResponseSchema.parse(
        (
          await api
            .as(team.owner)
            .get(API_ROUTES.workspace(team.slug).project(PROJECT_KEY).root)
        ).body,
      ).project.archivedAt,
    ).not.toBeNull()
  })
})
