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
import { STATUS_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient
let bus: BusSpy

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('status events on the bus', () => {
  test('a created status is announced with its project', async () => {
    const { users, project } = seedTaskProject()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), {
        name: 'Review',
        category: 'started',
      })

    expect(response.status).toBe(201)
    expect(bus.sent(STATUS_BUS_EVENT.CREATED)).toEqual([
      { projectId: project.id, status: expect.objectContaining({ name: 'Review' }) },
    ])
  })

  test('announces nothing for an invalid status', async () => {
    const { users } = seedTaskProject()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().statuses(), { name: '' })

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('a rename is announced without a category change', async () => {
    const { users, project, statuses } = seedTaskProject()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().statuses(statuses[1]?.id), {
        name: 'QA',
      })

    expect(response.status).toBe(200)
    expect(bus.sent(STATUS_BUS_EVENT.UPDATED)).toEqual([
      {
        projectId: project.id,
        status: expect.objectContaining({ name: 'QA' }),
        isCategoryChanged: false,
      },
    ])
  })

  test('a change of category is announced as such', async () => {
    const { users, statuses } = seedTaskProject()

    await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().statuses(statuses[2]?.id), {
        category: 'unstarted',
      })

    expect(bus.sent(STATUS_BUS_EVENT.UPDATED)).toEqual([
      expect.objectContaining({ isCategoryChanged: true }),
    ])
  })

  test('announces nothing when the status does not exist', async () => {
    const { users } = seedTaskProject()

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().statuses(UNKNOWN_ID), { name: 'QA' })

    expect(response.status).toBe(404)
    expect(bus.isSilent()).toBe(true)
  })

  test('a move is announced with the status it follows', async () => {
    const { users, project, statuses } = seedTaskProject()

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(statuses[3]?.id ?? ''),
      {
        afterId: statuses[0]?.id,
      },
    )

    expect(response.status).toBe(200)
    expect(bus.sent(STATUS_BUS_EVENT.MOVED)).toEqual([
      {
        projectId: project.id,
        status: expect.objectContaining({ id: statuses[3]?.id }),
        afterId: statuses[0]?.id,
      },
    ])
  })

  test('announces nothing when a move names an unknown neighbour', async () => {
    const { users, statuses } = seedTaskProject()

    const response = await api.as(users[OWNER].id).patch(
      API_ROUTES.workspace()
        .project()
        .statusPosition(statuses[3]?.id ?? ''),
      {
        afterId: UNKNOWN_ID,
      },
    )

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('a deletion names where its tasks went and how many moved', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[1]?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[OWNER].id)
      .delete(
        `${API_ROUTES.workspace().project().statuses(statuses[1]?.id)}?moveTo=${statuses[0]?.id}`,
      )

    expect(response.status).toBe(204)
    expect(bus.sent(STATUS_BUS_EVENT.DELETED)).toEqual([
      {
        projectId: project.id,
        statusId: statuses[1]?.id,
        moveTo: statuses[0]?.id,
        movedCount: 1,
      },
    ])
  })

  test('a deletion of an empty status moves nothing', async () => {
    const { users, statuses } = seedTaskProject()

    await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().statuses(statuses[1]?.id))

    expect(bus.sent(STATUS_BUS_EVENT.DELETED)).toEqual([
      expect.objectContaining({ moveTo: null, movedCount: 0 }),
    ])
  })

  test('announces nothing when the deletion fails in its transaction', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[1]?.id ?? '', users[OWNER].id)

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().statuses(statuses[1]?.id))

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })
})
