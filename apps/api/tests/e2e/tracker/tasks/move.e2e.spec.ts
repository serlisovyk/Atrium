import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  ERROR_CODE,
  errorResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, seedTaskProject, taskEventsOf } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const DAY_MS = 24 * 60 * 60 * 1000

let app: INestApplication
let jwtService: JwtService
let server: App

function move(userId: string, number: number, body: object, key = PROJECT_KEY) {
  return sendAs(
    server,
    jwtService,
    'post',
    userId,
    tasksPath(key, TEAM_SLUG, `/${number}/move`),
    body,
  )
}

function codeOf(response: request.Response) {
  return errorResponseSchema.parse(response.body).error.code
}

function columnOf(statusId: string) {
  return db.tasks
    .filter((task) => task.statusId === statusId)
    .toSorted((first, second) =>
      first.rank === second.rank
        ? first.id.localeCompare(second.id)
        : Number(first.rank > second.rank) - Number(first.rank < second.rank),
    )
    .map(({ number }) => number)
}

function seedColumns() {
  const seeded = seedTaskProject()

  const [backlog, unstarted, started, done] = seeded.statuses

  const creatorId = seeded.users[OWNER].id

  const web1 = addTask(seeded.project, started?.id ?? '', creatorId)
  const web2 = addTask(seeded.project, unstarted?.id ?? '', creatorId)
  const web3 = addTask(seeded.project, unstarted?.id ?? '', creatorId)
  const web4 = addTask(seeded.project, unstarted?.id ?? '', creatorId)
  const web5 = addTask(seeded.project, started?.id ?? '', creatorId)

  return {
    ...seeded,
    backlog: backlog?.id ?? '',
    unstarted: unstarted?.id ?? '',
    started: started?.id ?? '',
    done: done?.id ?? '',
    web1,
    web2,
    web3,
    web4,
    web5,
  }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/move', () => {
  test('moves WEB-3 from To do to In progress between WEB-1 and WEB-5', async () => {
    const { users, started, unstarted, web1, web3, web5 } = seedColumns()

    const response = await move(users[OWNER].id, 3, {
      statusId: started,
      beforeId: web1.id,
      afterId: web5.id,
    })

    const { task } = taskResponseSchema.parse(response.body)

    expect(response.status).toBe(200)
    expect(task).toMatchObject({ id: web3.id, key: 'WEB-3', statusId: started })
    expect(columnOf(started)).toEqual([1, 3, 5])
    expect(columnOf(unstarted)).toEqual([2, 4])
  })

  test('shows the card at its new place on the board', async () => {
    const { users, started, web1, web5 } = seedColumns()

    await move(users[OWNER].id, 3, {
      statusId: started,
      beforeId: web1.id,
      afterId: web5.id,
    })

    const response = await sendAs(
      server,
      jwtService,
      'get',
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG).replace(/\/tasks$/, '/board'),
    )

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(
      tasks
        .filter(({ statusId }) => statusId === started)
        .map(({ number }) => number),
    ).toEqual([1, 3, 5])
  })

  test('writes one status change to the history', async () => {
    const { users, started, unstarted, web3, web1, web5 } = seedColumns()

    await move(users[MEMBER].id, 3, {
      statusId: started,
      beforeId: web1.id,
      afterId: web5.id,
    })

    expect(taskEventsOf(web3.id)).toEqual([
      {
        type: 'status_changed',
        actorId: users[MEMBER].id,
        before: { statusId: unstarted, category: 'unstarted' },
        after: { statusId: started, category: 'started' },
      },
    ])
  })

  test('moves a card inside its column and writes no history', async () => {
    const { users, unstarted, web2, web3, web4 } = seedColumns()

    const response = await move(users[OWNER].id, 4, {
      statusId: unstarted,
      beforeId: null,
      afterId: web2.id,
    })

    expect(response.status).toBe(200)
    expect(columnOf(unstarted)).toEqual([4, 2, 3])
    expect(taskEventsOf(web4.id)).toEqual([])
    expect(taskEventsOf(web3.id)).toEqual([])
  })

  test.each([OWNER, ADMIN, MEMBER])('lets a %s move any card', async (role) => {
    const { users, started } = seedColumns()

    const response = await move(users[role].id, 2, { statusId: started })

    expect(response.status).toBe(200)
  })

  test('puts a card last in the column when no neighbour is named', async () => {
    const { users, started } = seedColumns()

    await move(users[OWNER].id, 3, { statusId: started })

    expect(columnOf(started)).toEqual([1, 5, 3])
  })

  test('puts a card right after the card above when only that one is named', async () => {
    const { users, started, web1 } = seedColumns()

    await move(users[OWNER].id, 3, { statusId: started, beforeId: web1.id })

    expect(columnOf(started)).toEqual([1, 3, 5])
  })

  test('puts a card right before the card below when only that one is named', async () => {
    const { users, started, web5 } = seedColumns()

    await move(users[OWNER].id, 3, { statusId: started, afterId: web5.id })

    expect(columnOf(started)).toEqual([1, 3, 5])
  })

  test('puts a card into an empty column', async () => {
    const { users, done, backlog } = seedColumns()

    await move(users[OWNER].id, 3, { statusId: backlog })
    await move(users[OWNER].id, 4, { statusId: done })

    expect(columnOf(backlog)).toEqual([3])
    expect(columnOf(done)).toEqual([4])
  })

  test('never sends the rank', async () => {
    const { users, started } = seedColumns()

    const response = await move(users[OWNER].id, 3, { statusId: started })

    expect(response.body).not.toHaveProperty('task.rank')
  })

  test('sets closedAt when the card goes into a done column', async () => {
    const { users, done } = seedColumns()

    const response = await move(users[OWNER].id, 3, { statusId: done })

    const { task } = taskResponseSchema.parse(response.body)

    expect(task.closedAt).not.toBeNull()
  })

  test('keeps closedAt when a card moves inside a done column', async () => {
    const { users, project, done } = seedColumns()

    const closedAt = new Date(Date.now() - 3 * DAY_MS)

    const first = addTask(project, done, users[OWNER].id, { closedAt })

    addTask(project, done, users[OWNER].id, { closedAt })

    await move(users[OWNER].id, first.number, { statusId: done })

    expect(first.closedAt).toEqual(closedAt)
  })

  test('clears closedAt when the card leaves a done column', async () => {
    const { users, project, done, started } = seedColumns()

    const task = addTask(project, done, users[OWNER].id, {
      closedAt: new Date(Date.now() - DAY_MS),
    })

    const response = await move(users[OWNER].id, task.number, { statusId: started })

    expect(taskResponseSchema.parse(response.body).task.closedAt).toBeNull()
  })

  describe('permissions', () => {
    test('lets a guest move a task assigned to them', async () => {
      const { users, project, started } = seedColumns()

      addProjectGuest(project, users[GUEST].id)

      const own = addTask(project, started, users[OWNER].id, {
        assigneeId: users[GUEST].id,
      })

      const response = await move(users[GUEST].id, own.number, {
        statusId: started,
        afterId: null,
      })

      expect(response.status).toBe(200)
    })

    test('answers 403 to a guest who moves a task of someone else', async () => {
      const { users, project, started } = seedColumns()

      addProjectGuest(project, users[GUEST].id)

      const response = await move(users[GUEST].id, 3, { statusId: started })

      expect(response.status).toBe(403)
      expect(columnOf(started)).toEqual([1, 5])
    })

    test('answers 404 to a guest who was not added to the project', async () => {
      const { users, started } = seedColumns()

      const response = await move(users[GUEST].id, 3, { statusId: started })

      expect(response.status).toBe(404)
    })

    test('answers 409 on an archived project, before the task is looked up', async () => {
      const { users, project, started } = seedColumns()

      project.archivedAt = new Date()

      const found = await move(users[OWNER].id, 3, { statusId: started })
      const missing = await move(users[OWNER].id, 99, { statusId: started })

      expect([found.status, missing.status]).toEqual([409, 409])
      expect(codeOf(found)).toBe(ERROR_CODE.PROJECT_ARCHIVED)
      expect(columnOf(started)).toEqual([1, 5])
    })
  })

  describe('neighbours', () => {
    test('answers 422 for a neighbour of another project', async () => {
      const { teamId, users, started } = seedColumns()

      const other = addProject(teamId, 'OTH')

      const [otherStatus] = addStatuses(other.id, ['started'])

      const foreign = addTask(other, otherStatus?.id ?? '', users[OWNER].id)

      const above = await move(users[OWNER].id, 3, {
        statusId: started,
        beforeId: foreign.id,
      })

      const below = await move(users[OWNER].id, 3, {
        statusId: started,
        afterId: foreign.id,
      })

      expect([above.status, below.status]).toEqual([422, 422])
      expect(codeOf(above)).toBe(ERROR_CODE.INVALID_NEIGHBOUR)
      expect(columnOf(started)).toEqual([1, 5])
    })

    test('answers 422 for a neighbour of another workspace', async () => {
      const { users, started } = seedColumns()

      const otherTeam = addWorkspace('other')

      const project = addProject(otherTeam.id, 'OTH')

      const [status] = addStatuses(project.id, ['started'])

      const foreign = addTask(project, status?.id ?? '', users[OWNER].id)

      const response = await move(users[OWNER].id, 3, {
        statusId: started,
        beforeId: foreign.id,
      })

      expect(response.status).toBe(422)
    })

    test('answers 422 for a neighbour that does not exist', async () => {
      const { users, started } = seedColumns()

      const response = await move(users[OWNER].id, 3, {
        statusId: started,
        beforeId: UNKNOWN_ID,
      })

      expect(response.status).toBe(422)
      expect(codeOf(response)).toBe(ERROR_CODE.INVALID_NEIGHBOUR)
    })

    test('answers 422 for a neighbour in another column', async () => {
      const { users, started, web2 } = seedColumns()

      const response = await move(users[OWNER].id, 3, {
        statusId: started,
        beforeId: web2.id,
      })

      expect(response.status).toBe(422)
    })

    test('answers 422 when the card is its own neighbour', async () => {
      const { users, unstarted, web3 } = seedColumns()

      const response = await move(users[OWNER].id, 3, {
        statusId: unstarted,
        beforeId: web3.id,
      })

      expect(response.status).toBe(422)
    })

    test('answers 422 when the card above stands below the card below', async () => {
      const { users, started, web1, web5 } = seedColumns()

      const response = await move(users[OWNER].id, 3, {
        statusId: started,
        beforeId: web5.id,
        afterId: web1.id,
      })

      expect(response.status).toBe(422)
      expect(columnOf(started)).toEqual([1, 5])
    })

    test('writes nothing when a neighbour is refused', async () => {
      const { users, started, web2, web3 } = seedColumns()

      await move(users[OWNER].id, 3, { statusId: started, beforeId: web2.id })

      expect(web3.statusId).not.toBe(started)
      expect(taskEventsOf(web3.id)).toEqual([])
    })
  })

  describe('ranks', () => {
    test('renumbers a column whose neighbours share a rank and still places the card', async () => {
      const { users, project, backlog } = seedColumns()

      const creatorId = users[OWNER].id

      const first = addTask(project, backlog, creatorId, { rank: 'V' })
      const second = addTask(project, backlog, creatorId, { rank: 'V' })

      addTask(project, backlog, creatorId, { rank: 'k' })

      const [above, below] = [first, second].toSorted((one, two) =>
        one.id.localeCompare(two.id),
      )

      const response = await move(users[OWNER].id, 3, {
        statusId: backlog,
        beforeId: above?.id,
        afterId: below?.id,
      })

      const ranks = db.tasks
        .filter(({ statusId }) => statusId === backlog)
        .map(({ rank }) => rank)

      expect(response.status).toBe(200)
      expect(new Set(ranks).size).toBe(ranks.length)
      expect(columnOf(backlog).indexOf(3)).toBe(
        columnOf(backlog).indexOf(above?.number ?? 0) + 1,
      )
    })

    test('gives the same slot to two cards moved one after the other two different ranks', async () => {
      const { users, started, web1, web5 } = seedColumns()

      await move(users[OWNER].id, 3, {
        statusId: started,
        beforeId: web1.id,
        afterId: web5.id,
      })

      await move(users[OWNER].id, 4, {
        statusId: started,
        beforeId: web1.id,
        afterId: web5.id,
      })

      const ranks = db.tasks
        .filter(({ statusId }) => statusId === started)
        .map(({ rank }) => rank)

      expect(new Set(ranks).size).toBe(4)
      expect(columnOf(started)).toEqual([1, 4, 3, 5])
    })
  })

  describe('requests', () => {
    test('answers 404 for a task the project does not have', async () => {
      const { users, started } = seedColumns()

      const response = await move(users[OWNER].id, 99, { statusId: started })

      expect(response.status).toBe(404)
    })

    test('answers 404 for a project of another workspace and a stranger', async () => {
      const { users, started } = seedColumns()

      const outsider = addUser('Olga')

      const otherTeam = addWorkspace('other')

      join(outsider.id, otherTeam.id, OWNER)

      const stranger = await move(outsider.id, 3, { statusId: started })
      const unknownKey = await move(
        users[OWNER].id,
        3,
        { statusId: started },
        'NOPE',
      )

      expect([stranger.status, unknownKey.status]).toEqual([404, 404])
    })

    test('answers 400 to a status of another project', async () => {
      const { teamId, users } = seedColumns()

      const other = addProject(teamId, 'OTH')

      const [otherStatus] = addStatuses(other.id, ['started'])

      const response = await move(users[OWNER].id, 3, { statusId: otherStatus?.id })

      expect(response.status).toBe(400)
      expect(response.body).toMatchObject({
        error: { details: { statusId: 'INVALID' } },
      })
    })

    test.each([
      ['no status', {}],
      ['a status that is not an id', { statusId: 'done' }],
      ['a neighbour that is not an id', { statusId: UNKNOWN_ID, beforeId: 'WEB-1' }],
    ])('answers 400 for %s', async (_label, body) => {
      const { users } = seedColumns()

      const response = await move(users[OWNER].id, 3, body)

      expect(response.status).toBe(400)
    })

    test('answers 400 for a number that is not a positive integer', async () => {
      const { users, started } = seedColumns()

      const response = await sendAs(
        server,
        jwtService,
        'post',
        users[OWNER].id,
        tasksPath(PROJECT_KEY, TEAM_SLUG, '/zero/move'),
        { statusId: started },
      )

      expect(response.status).toBe(400)
    })

    test('answers 401 without a token', async () => {
      const { started } = seedColumns()

      const response = await request(server)
        .post(tasksPath(PROJECT_KEY, TEAM_SLUG, '/3/move'))
        .send({ statusId: started })

      expect(response.status).toBe(401)
    })
  })
})
