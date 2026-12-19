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
import { TASK_TEMPLATE_BUS_EVENT } from '@shared/constants'
import { spyOnBus, type BusSpy } from '../../../../support/bus-events'
import { resetFakePrisma } from '../../../../support/fake-prisma'
import { sendAs } from '../../../../support/requests'
import { addProject, addTaskTemplate, seedTeam } from '../../../../support/seed'
import { taskTemplatesPath } from '../../../../support/task-templates'
import { TEAM_SLUG, UNKNOWN_ID } from '../../../../support/tasks'
import { createTestApp } from '../../../../support/test-app'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App
let bus: BusSpy

function seed() {
  const { teamId, users } = seedTeam(TEAM_SLUG)

  return { users, project: addProject(teamId, 'WEB') }
}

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

describe('task template events on the bus', () => {
  test('a created template is announced with its project', async () => {
    const { users, project } = seed()

    const response = await send('post', users[OWNER].id, taskTemplatesPath(), {
      name: 'Bug',
      titlePrefix: 'Bug:',
    })

    expect(response.status).toBe(201)
    expect(bus.sent(TASK_TEMPLATE_BUS_EVENT.CREATED)).toEqual([
      { projectId: project.id, template: expect.objectContaining({ name: 'Bug' }) },
    ])
  })

  test('announces nothing for an invalid template', async () => {
    const { users } = seed()

    const response = await send('post', users[OWNER].id, taskTemplatesPath(), {
      name: '',
    })

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('an update is announced', async () => {
    const { users, project } = seed()

    const template = addTaskTemplate(project.id, 'Bug')

    const response = await send(
      'patch',
      users[OWNER].id,
      taskTemplatesPath(`/${template.id}`),
      { name: 'Defect' },
    )

    expect(response.status).toBe(200)
    expect(bus.sent(TASK_TEMPLATE_BUS_EVENT.UPDATED)).toEqual([
      {
        projectId: project.id,
        template: expect.objectContaining({ id: template.id, name: 'Defect' }),
      },
    ])
  })

  test('a deletion is announced with the id of the template', async () => {
    const { users, project } = seed()

    const template = addTaskTemplate(project.id, 'Bug')

    const response = await send(
      'delete',
      users[OWNER].id,
      taskTemplatesPath(`/${template.id}`),
    )

    expect(response.status).toBe(204)
    expect(bus.sent(TASK_TEMPLATE_BUS_EVENT.DELETED)).toEqual([
      { projectId: project.id, templateId: template.id },
    ])
  })

  test('announces nothing when the template does not exist', async () => {
    const { users } = seed()

    const response = await send(
      'delete',
      users[OWNER].id,
      taskTemplatesPath(`/${UNKNOWN_ID}`),
    )

    expect(response.status).toBe(404)
    expect(bus.isSilent()).toBe(true)
  })
})
