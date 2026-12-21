import type { INestApplication } from '@nestjs/common'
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
import { LABEL_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addLabel, addProject, addStatus } from '@tests/support/seed/projects'
import { addTask, addTaskLabel } from '@tests/support/seed/tasks'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient
let bus: BusSpy

function seed() {
  const { teamId, users } = seedTeam()

  return { users, project: addProject(teamId, PROJECT_KEY) }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('label events on the bus', () => {
  test('a created label is announced with its project', async () => {
    const { users, project } = seed()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().labels(), {
        name: 'bug',
        color: 'red',
      })

    expect(response.status).toBe(201)
    expect(bus.sent(LABEL_BUS_EVENT.CREATED)).toEqual([
      { projectId: project.id, label: expect.objectContaining({ name: 'bug' }) },
    ])
  })

  test('announces nothing for an invalid label or a taken name', async () => {
    const { users, project } = seed()

    addLabel(project.id, 'bug')

    const invalid = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().labels(), { name: '' })

    const taken = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().labels(), {
        name: 'bug',
        color: 'red',
      })

    expect(invalid.status).toBe(400)
    expect(taken.status).toBe(409)
    expect(bus.isSilent()).toBe(true)
  })

  test('an update is announced', async () => {
    const { users, project } = seed()

    const label = addLabel(project.id, 'bug')

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().labels(label.id), { name: 'defect' })

    expect(response.status).toBe(200)
    expect(bus.sent(LABEL_BUS_EVENT.UPDATED)).toEqual([
      {
        projectId: project.id,
        label: expect.objectContaining({ id: label.id, name: 'defect' }),
      },
    ])
  })

  test('announces nothing when the label does not exist', async () => {
    const { users } = seed()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().labels(UNKNOWN_ID), { name: 'defect' })

    expect(response.status).toBe(404)
    expect(bus.isSilent()).toBe(true)
  })

  test('a deletion counts the tasks that lost the label', async () => {
    const { users, project } = seed()

    const label = addLabel(project.id, 'bug')

    const status = addStatus(project.id, 'a')

    addTaskLabel(addTask(project, status.id, users[OWNER].id).id, label.id)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels(label.id))

    expect(response.status).toBe(204)
    expect(bus.sent(LABEL_BUS_EVENT.DELETED)).toEqual([
      { projectId: project.id, labelId: label.id, taskCount: 1 },
    ])
  })

  test('announces nothing when the label to delete does not exist', async () => {
    const { users } = seed()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().labels(UNKNOWN_ID))

    expect(response.status).toBe(404)
    expect(bus.isSilent()).toBe(true)
  })
})
