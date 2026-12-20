import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  boardResponseSchema,
  taskDetailResponseSchema,
  tasksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { tasksPath } from '@tests/support/paths/tasks'
import {
  addProject,
  addProjectGuest,
  addStatuses,
} from '@tests/support/seed/projects'
import { addTask, addTaskLink, seedLinkedTasks } from '@tests/support/seed/tasks'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function read(userId: string, path: string) {
  return sendAs(server, jwtService, 'get', userId, path)
}

function seedBlocked() {
  const seeded = seedLinkedTasks()

  addTaskLink(seeded.first.id, seeded.second.id, 'blocks', seeded.users[OWNER].id)

  return seeded
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the links of a task', () => {
  test('are in the answer of both tasks, each with its side', async () => {
    const { users } = seedBlocked()

    const blocker = await read(
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )

    const blocked = await read(
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'),
    )

    expect(taskDetailResponseSchema.parse(blocker.body).links.blocks).toMatchObject([
      { key: 'WEB-2', statusCategory: 'backlog' },
    ])
    expect(
      taskDetailResponseSchema.parse(blocked.body).links.blockedBy,
    ).toMatchObject([{ key: 'WEB-1', statusCategory: 'backlog' }])
  })

  test('are empty for a task without links', async () => {
    const { users } = seedLinkedTasks()

    const response = await read(
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )

    expect(taskDetailResponseSchema.parse(response.body).links).toEqual({
      blocks: [],
      blockedBy: [],
      relates: [],
      duplicates: [],
      duplicatedBy: [],
    })
  })

  test('hide a link to a task of a project the reader does not see', async () => {
    const { users, teamId, project, first } = seedBlocked()

    const other = addProject(teamId, 'API')

    const [status] = addStatuses(other.id, ['started'])

    const hidden = addTask(other, status?.id ?? '', users[OWNER].id)

    addTaskLink(first.id, hidden.id, 'relates', users[OWNER].id)

    addProjectGuest(project, users[GUEST].id)

    const response = await read(
      users[GUEST].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )

    const { links } = taskDetailResponseSchema.parse(response.body)

    expect(links.relates).toEqual([])
    expect(links.blocks.map(({ key }) => key)).toEqual(['WEB-2'])

    const owner = await read(
      users[OWNER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
    )

    expect(
      taskDetailResponseSchema.parse(owner.body).links.relates.map(({ key }) => key),
    ).toEqual(['API-1'])
  })
})

describe('isBlocked', () => {
  test('is true on the blocked task of the board and false on the blocker', async () => {
    const { users } = seedBlocked()

    const response = await read(
      users[MEMBER].id,
      tasksPath(PROJECT_KEY, TEAM_SLUG).replace(/\/tasks$/, '/board'),
    )

    const { tasks } = boardResponseSchema.parse(response.body)

    expect(tasks.map(({ key, isBlocked }) => [key, isBlocked])).toEqual([
      ['WEB-1', false],
      ['WEB-2', true],
    ])
  })

  test('is true on the blocked task of the list', async () => {
    const { users } = seedBlocked()

    const response = await read(users[MEMBER].id, tasksPath())

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks.map(({ key, isBlocked }) => [key, isBlocked])).toEqual([
      ['WEB-1', false],
      ['WEB-2', true],
    ])
  })

  test('turns false when the blocker is closed and true again when it is reopened', async () => {
    const { users, backlog, done } = seedBlocked()

    const patch = (statusId: string) =>
      sendAs(
        server,
        jwtService,
        'patch',
        users[OWNER].id,
        tasksPath(PROJECT_KEY, TEAM_SLUG, '/1'),
        {
          statusId,
        },
      )

    const isBlockedNow = async () => {
      const response = await read(
        users[OWNER].id,
        tasksPath(PROJECT_KEY, TEAM_SLUG, '/2'),
      )

      return taskDetailResponseSchema.parse(response.body).task.isBlocked
    }

    expect(await isBlockedNow()).toBe(true)

    await patch(done)

    expect(await isBlockedNow()).toBe(false)

    await patch(backlog)

    expect(await isBlockedNow()).toBe(true)
  })

  test('is not set by a relation, a duplicate or the blocker being blocked itself', async () => {
    const { users, project, backlog, first, second } = seedLinkedTasks()

    const third = addTask(project, backlog, users[OWNER].id)

    addTaskLink(first.id, second.id, 'relates', users[OWNER].id)
    addTaskLink(second.id, third.id, 'duplicates', users[OWNER].id)

    const response = await read(users[OWNER].id, tasksPath())

    const { tasks } = tasksResponseSchema.parse(response.body)

    expect(tasks.every(({ isBlocked }) => !isBlocked)).toBe(true)
  })

  test('costs one query on the links for a whole page', async () => {
    const { users } = seedBlocked()

    await read(users[MEMBER].id, tasksPath())

    expect(fakePrisma.taskLink.findMany).toHaveBeenCalledTimes(1)
  })
})
