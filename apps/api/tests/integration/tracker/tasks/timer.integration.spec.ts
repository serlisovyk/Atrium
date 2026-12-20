import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  startTimerResponseSchema,
  stopTimerResponseSchema,
  taskResponseSchema,
  timerResponseSchema,
  timeEntriesResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  startQueryCounter,
  type QueryCounter,
} from '@tests/support/integration/query-count'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'
import { TIMER_PATH } from '@tests/support/paths/tasks'

const { MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@task-timer-integration.test'

const DAY = '2026-12-11'

const MINUTE_MS = 60_000

let app: INestApplication
let prisma: PrismaService
let server: App
let queries: QueryCounter

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function callAs(
  method: 'get' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  const call = request(server)[method](path).set('Authorization', `Bearer ${token}`)

  return body ? call.send(body) : call
}

function projectPath(team: Pick<Team, 'slug'>, suffix = '') {
  return `${WORKSPACES_PATH}/${team.slug}/projects${suffix}`
}

function taskPath(team: Pick<Team, 'slug'>, number: number, suffix = '') {
  return projectPath(team, `/${PROJECT_KEY}/tasks/${number}${suffix}`)
}

async function createTask(team: Team, title = 'Task') {
  const response = await callAs(
    'post',
    team.owner,
    projectPath(team, `/${PROJECT_KEY}/tasks`),
    {
      title,
    },
  )

  return taskResponseSchema.parse(response.body).task
}

async function createScene() {
  const team = await createTeam('Team')

  await callAs('post', team.owner, projectPath(team), {
    name: 'Website',
    key: PROJECT_KEY,
  })

  return {
    team,
    first: await createTask(team, 'First'),
    second: await createTask(team, 'Second'),
  }
}

function startOn(team: Team, session: Session, number: number) {
  return callAs('post', session, taskPath(team, number, '/timer'), { date: DAY })
}

async function backdate(session: Session, minutes: number) {
  await prisma.db.taskTimer.update({
    where: { userId: session.id },
    data: { startedAt: new Date(Date.now() - minutes * MINUTE_MS - 5000) },
  })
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

    const current = await callAs('get', member, TIMER_PATH)

    expect(timerResponseSchema.parse(current.body).timer?.id).toBe(timer.id)

    const entries = await callAs(
      'get',
      member,
      taskPath(team, first.number, '/time-entries'),
    )

    expect(timeEntriesResponseSchema.parse(entries.body).entries).toHaveLength(1)
    expect(
      (await callAs('get', member, taskPath(team, first.number))).body,
    ).toMatchObject({ task: { spentMinutes: 5 } })
  })

  test('stops the timer into an entry, and a second stop answers 404', async () => {
    const { team, first } = await createScene()

    await startOn(team, team.owner, first.number)
    await backdate(team.owner, 90)

    const stopped = await callAs('post', team.owner, `${TIMER_PATH}/stop`)

    expect(stopTimerResponseSchema.parse(stopped.body).entry).toMatchObject({
      taskId: first.id,
      minutes: 90,
    })
    expect((await callAs('post', team.owner, `${TIMER_PATH}/stop`)).status).toBe(404)
    expect((await callAs('get', team.owner, TIMER_PATH)).body).toEqual({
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
    const read = await callAs('get', other.owner, TIMER_PATH)

    expect(foreign.status).toBe(404)
    expect(read.body).toEqual({ timer: null })
    expect(await prisma.db.taskTimer.count({ where: { taskId: first.id } })).toBe(1)
  })

  test('archiving the project saves the timers that run in it as entries', async () => {
    const { team, first } = await createScene()

    const member = await addMember(team, MEMBER)

    await startOn(team, member, first.number)
    await backdate(member, 12)

    const response = await callAs(
      'post',
      team.owner,
      projectPath(team, `/${PROJECT_KEY}/archive`),
    )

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

      const response = await callAs(
        'post',
        team.owner,
        projectPath(team, `/${PROJECT_KEY}/archive`),
      )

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

    const response = await callAs(
      'delete',
      team.owner,
      `${WORKSPACES_PATH}/${team.slug}/members/${member.id}`,
    )

    expect(response.status).toBe(204)
    expect(await prisma.db.taskTimer.count({ where: { userId: member.id } })).toBe(0)
    expect(
      await prisma.db.timeEntry.findMany({ where: { taskId: first.id } }),
    ).toMatchObject([{ authorId: member.id, minutes: 3 }])
  })

  test('answers 409 for an archived project and keeps the project readable', async () => {
    const { team, first } = await createScene()

    await callAs('post', team.owner, projectPath(team, `/${PROJECT_KEY}/archive`))

    const response = await startOn(team, team.owner, first.number)

    expect(response.status).toBe(409)
    expect(
      projectResponseSchema.parse(
        (await callAs('get', team.owner, projectPath(team, `/${PROJECT_KEY}`))).body,
      ).project.archivedAt,
    ).not.toBeNull()
  })
})
