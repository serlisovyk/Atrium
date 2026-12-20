import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { SPRINT_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import { sendAs } from '@tests/support/http/bearer'
import { sprintsPath } from '@tests/support/paths/sprints'
import { addStatuses } from '@tests/support/seed/projects'
import { addSprint, seedSprintProject } from '@tests/support/seed/sprints'
import { addTask } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App
let bus: BusSpy

function send(
  method: 'post' | 'patch' | 'delete',
  userId: string,
  path: string,
  body?: object,
) {
  return sendAs(server, jwtService, method, userId, path, body)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('sprint events on the bus', () => {
  test('a created sprint is announced with its project', async () => {
    const { users, project } = seedSprintProject()

    const response = await send('post', users[OWNER].id, sprintsPath(), {})

    expect(response.status).toBe(201)
    expect(bus.sent(SPRINT_BUS_EVENT.CREATED)).toEqual([
      { projectId: project.id, sprint: expect.objectContaining({ number: 1 }) },
    ])
  })

  test('announces nothing when sprints are disabled', async () => {
    const { users } = seedSprintProject(false)

    const response = await send('post', users[OWNER].id, sprintsPath(), {})

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('an edit and a start are announced as updates without moved tasks', async () => {
    const { users, project } = seedSprintProject()

    const sprint = addSprint(project)

    await send('patch', users[OWNER].id, sprintsPath(`/${sprint.id}`), {
      name: 'Alpha',
    })

    await send('post', users[OWNER].id, sprintsPath(`/${sprint.id}/start`))

    expect(bus.sent(SPRINT_BUS_EVENT.UPDATED)).toEqual([
      {
        projectId: project.id,
        sprint: expect.objectContaining({ name: 'Alpha' }),
        movedCount: 0,
      },
      {
        projectId: project.id,
        sprint: expect.objectContaining({ state: 'active' }),
        movedCount: 0,
      },
    ])
  })

  test('announces nothing when the sprint does not exist', async () => {
    const { users } = seedSprintProject()

    const response = await send(
      'patch',
      users[OWNER].id,
      sprintsPath(`/${UNKNOWN_ID}`),
      { name: 'Alpha' },
    )

    expect(response.status).toBe(404)
    expect(bus.isSilent()).toBe(true)
  })

  test('a completion counts the open tasks it moved', async () => {
    const { users, project } = seedSprintProject()

    const [todo] = addStatuses(project.id, ['unstarted', 'done'])

    const sprint = addSprint(project, { state: 'active' })

    addTask(project, todo?.id ?? '', users[OWNER].id, { sprintId: sprint.id })

    const response = await send(
      'post',
      users[OWNER].id,
      sprintsPath(`/${sprint.id}/complete`),
      {},
    )

    expect(response.status).toBe(200)
    expect(bus.sent(SPRINT_BUS_EVENT.UPDATED)).toEqual([
      {
        projectId: project.id,
        sprint: expect.objectContaining({ state: 'completed' }),
        movedCount: 1,
      },
    ])
  })

  test('a deletion counts the tasks that left the sprint', async () => {
    const { users, project } = seedSprintProject()

    const [todo] = addStatuses(project.id, ['unstarted'])

    const sprint = addSprint(project)

    addTask(project, todo?.id ?? '', users[OWNER].id, { sprintId: sprint.id })

    const response = await send(
      'delete',
      users[OWNER].id,
      sprintsPath(`/${sprint.id}`),
    )

    expect(response.status).toBe(204)
    expect(bus.sent(SPRINT_BUS_EVENT.DELETED)).toEqual([
      { projectId: project.id, sprintId: sprint.id, movedCount: 1 },
    ])
  })

  test('announces nothing when an active sprint is deleted', async () => {
    const { users, project } = seedSprintProject()

    const sprint = addSprint(project, { state: 'active' })

    const response = await send(
      'delete',
      users[OWNER].id,
      sprintsPath(`/${sprint.id}`),
    )

    expect(response.status).toBeGreaterThanOrEqual(400)
    expect(bus.isSilent()).toBe(true)
  })
})
