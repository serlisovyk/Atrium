import type { INestApplication } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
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
import { STATUS_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addTask, seedTaskProject } from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

const STATUSES_PATH = '/api/v1/workspaces/team/projects/WEB/statuses'

let app: INestApplication
let jwtService: JwtService
let server: App
let emit: ReturnType<typeof spyOnBus>

function spyOnBus() {
  return vi.spyOn(app.get(EventEmitter2, { strict: false }), 'emitAsync')
}

function emitted(name: string): unknown[] {
  return emit.mock.calls
    .filter(([event]) => event === name)
    .map(([, payload]) => payload)
}

function as(
  userId: string,
  method: 'post' | 'patch' | 'delete',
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
  emit = spyOnBus()
})

afterEach(() => vi.restoreAllMocks())

describe('status events on the bus', () => {
  test('a created status is announced with its project', async () => {
    const { users, project } = seedTaskProject()

    const response = await as(users[OWNER].id, 'post', STATUSES_PATH, {
      name: 'Review',
      category: 'started',
    })

    expect(response.status).toBe(201)
    expect(emitted(STATUS_BUS_EVENT.CREATED)).toEqual([
      { projectId: project.id, status: expect.objectContaining({ name: 'Review' }) },
    ])
  })

  test('announces nothing for an invalid status', async () => {
    const { users } = seedTaskProject()

    const response = await as(users[OWNER].id, 'post', STATUSES_PATH, { name: '' })

    expect(response.status).toBe(400)
    expect(emit).not.toHaveBeenCalled()
  })

  test('a rename is announced without a category change', async () => {
    const { users, project, statuses } = seedTaskProject()

    const response = await as(
      users[OWNER].id,
      'patch',
      `${STATUSES_PATH}/${statuses[1]?.id}`,
      { name: 'QA' },
    )

    expect(response.status).toBe(200)
    expect(emitted(STATUS_BUS_EVENT.UPDATED)).toEqual([
      {
        projectId: project.id,
        status: expect.objectContaining({ name: 'QA' }),
        isCategoryChanged: false,
      },
    ])
  })

  test('a change of category is announced as such', async () => {
    const { users, statuses } = seedTaskProject()

    await as(users[OWNER].id, 'patch', `${STATUSES_PATH}/${statuses[2]?.id}`, {
      category: 'unstarted',
    })

    expect(emitted(STATUS_BUS_EVENT.UPDATED)).toEqual([
      expect.objectContaining({ isCategoryChanged: true }),
    ])
  })

  test('announces nothing when the status does not exist', async () => {
    const { users } = seedTaskProject()

    const response = await as(
      users[OWNER].id,
      'patch',
      `${STATUSES_PATH}/${UNKNOWN_ID}`,
      { name: 'QA' },
    )

    expect(response.status).toBe(404)
    expect(emit).not.toHaveBeenCalled()
  })

  test('a move is announced with the status it follows', async () => {
    const { users, project, statuses } = seedTaskProject()

    const response = await as(
      users[OWNER].id,
      'patch',
      `${STATUSES_PATH}/${statuses[3]?.id}/position`,
      { afterId: statuses[0]?.id },
    )

    expect(response.status).toBe(200)
    expect(emitted(STATUS_BUS_EVENT.MOVED)).toEqual([
      {
        projectId: project.id,
        status: expect.objectContaining({ id: statuses[3]?.id }),
        afterId: statuses[0]?.id,
      },
    ])
  })

  test('announces nothing when a move names an unknown neighbour', async () => {
    const { users, statuses } = seedTaskProject()

    const response = await as(
      users[OWNER].id,
      'patch',
      `${STATUSES_PATH}/${statuses[3]?.id}/position`,
      { afterId: UNKNOWN_ID },
    )

    expect(response.status).toBe(400)
    expect(emit).not.toHaveBeenCalled()
  })

  test('a deletion names where its tasks went and how many moved', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[1]?.id ?? '', users[OWNER].id)

    const response = await as(
      users[OWNER].id,
      'delete',
      `${STATUSES_PATH}/${statuses[1]?.id}?moveTo=${statuses[0]?.id}`,
    )

    expect(response.status).toBe(204)
    expect(emitted(STATUS_BUS_EVENT.DELETED)).toEqual([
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

    await as(users[OWNER].id, 'delete', `${STATUSES_PATH}/${statuses[1]?.id}`)

    expect(emitted(STATUS_BUS_EVENT.DELETED)).toEqual([
      expect.objectContaining({ moveTo: null, movedCount: 0 }),
    ])
  })

  test('announces nothing when the deletion fails in its transaction', async () => {
    const { users, project, statuses } = seedTaskProject()

    addTask(project, statuses[1]?.id ?? '', users[OWNER].id)

    const response = await as(
      users[OWNER].id,
      'delete',
      `${STATUSES_PATH}/${statuses[1]?.id}`,
    )

    expect(response.status).toBe(400)
    expect(emit).not.toHaveBeenCalled()
  })
})
