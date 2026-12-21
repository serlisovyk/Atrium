import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { watcherIdsOf, watchRowOf } from '@tests/support/domain/watchers'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { MEMBER } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@task-auto-watch-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

function sorted(...sessions: Session[]) {
  return sessions.map(({ id }) => id).toSorted()
}

async function createScene() {
  const team = await createTeam('Team')

  await createProject(api, team)

  return {
    team,
    bob: await addMember(team, MEMBER),
    carol: await addMember(team, MEMBER),
  }
}

function assign(team: Team, number: number, assignee: Session) {
  return api
    .as(team.owner)
    .patch(API_ROUTES.workspace(team.slug).project().task(number).root, {
      assigneeId: assignee.id,
    })
}

function comment(team: Team, number: number, actor: Session) {
  return api
    .as(actor)
    .post(API_ROUTES.workspace(team.slug).project().task(number).comments(), {
      body: 'Looks good',
    })
}

function watch(team: Team, number: number, actor: Session) {
  return api
    .as(actor)
    .put(API_ROUTES.workspace(team.slug).project().task(number).watch)
}

function unwatch(team: Team, number: number, actor: Session) {
  return api
    .as(actor)
    .delete(API_ROUTES.workspace(team.slug).project().task(number).watch)
}

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the people who watch a task by themselves, on PostgreSQL', () => {
  test('a new task is watched by its creator', async () => {
    const { team, bob } = await createScene()

    const task = await createTask(api, team, bob)

    expect(await watcherIdsOf(prisma, task.id)).toEqual(sorted(bob))
  })

  test('a new task with an assignee is watched by its creator and the assignee', async () => {
    const { team, bob } = await createScene()

    const task = await createTask(api, team, team.owner, { assigneeId: bob.id })

    expect(await watcherIdsOf(prisma, task.id)).toEqual(sorted(team.owner, bob))
  })

  test('a new assignee starts watching and the previous one keeps watching', async () => {
    const { team, bob, carol } = await createScene()

    const task = await createTask(api, team, team.owner, { assigneeId: bob.id })

    await assign(team, task.number, carol)

    expect(await watcherIdsOf(prisma, task.id)).toEqual(
      sorted(team.owner, bob, carol),
    )
  })

  test('an edit that leaves the assignee alone adds nobody', async () => {
    const { team, bob } = await createScene()

    const task = await createTask(api, team, team.owner, { assigneeId: bob.id })

    await api
      .as(team.owner)
      .patch(API_ROUTES.workspace(team.slug).project().task(task.number).root, {
        title: 'Fix the logout',
      })

    expect(await watcherIdsOf(prisma, task.id)).toEqual(sorted(team.owner, bob))
  })

  test('the author of a comment starts watching', async () => {
    const { team, bob } = await createScene()

    const task = await createTask(api, team, team.owner)

    expect((await comment(team, task.number, bob)).status).toBe(201)

    await vi.waitFor(async () =>
      expect(await watcherIdsOf(prisma, task.id)).toEqual(sorted(team.owner, bob)),
    )
  })

  test('a person who stopped watching is not brought back by being assigned', async () => {
    const { team, bob } = await createScene()

    const task = await createTask(api, team, team.owner)

    await unwatch(team, task.number, bob)
    await assign(team, task.number, bob)

    expect((await watchRowOf(prisma, task.id, bob))?.unwatchedAt).toBeInstanceOf(
      Date,
    )
    expect(await watcherIdsOf(prisma, task.id)).toEqual(sorted(team.owner))
  })

  test('a person who stopped watching is not brought back by a comment of theirs', async () => {
    const { team, bob } = await createScene()

    const task = await createTask(api, team, team.owner)

    await unwatch(team, task.number, bob)
    await comment(team, task.number, bob)
    await comment(team, task.number, team.owner)

    await vi.waitFor(async () =>
      expect((await watchRowOf(prisma, task.id, bob))?.unwatchedAt).toBeInstanceOf(
        Date,
      ),
    )
    expect(await watcherIdsOf(prisma, task.id)).toEqual(sorted(team.owner))
  })

  test('the creator who stopped watching is not brought back by assigning themselves', async () => {
    const { team } = await createScene()

    const task = await createTask(api, team, team.owner)

    await unwatch(team, task.number, team.owner)
    await assign(team, task.number, team.owner)

    expect(await watcherIdsOf(prisma, task.id)).toEqual([])
  })

  test('watching again brings a person who stopped back, and the next events leave them be', async () => {
    const { team, bob } = await createScene()

    const task = await createTask(api, team, team.owner)

    await unwatch(team, task.number, bob)
    await watch(team, task.number, bob)
    await assign(team, task.number, bob)

    expect(await watcherIdsOf(prisma, task.id)).toEqual(sorted(team.owner, bob))
  })
})
