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
import { TASK_TEMPLATE_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addProject } from '@tests/support/seed/projects'
import { addTaskTemplate } from '@tests/support/seed/task-templates'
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

describe('task template events on the bus', () => {
  test('a created template is announced with its project', async () => {
    const { users, project } = seed()

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().taskTemplates(), {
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

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().project().taskTemplates(), {
        name: '',
      })

    expect(response.status).toBe(400)
    expect(bus.isSilent()).toBe(true)
  })

  test('an update is announced', async () => {
    const { users, project } = seed()

    const template = addTaskTemplate(project.id, 'Bug')

    const response = await api
      .as(users[OWNER].id)
      .patch(API_ROUTES.workspace().project().taskTemplates(template.id), {
        name: 'Defect',
      })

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

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().taskTemplates(template.id))

    expect(response.status).toBe(204)
    expect(bus.sent(TASK_TEMPLATE_BUS_EVENT.DELETED)).toEqual([
      { projectId: project.id, templateId: template.id },
    ])
  })

  test('announces nothing when the template does not exist', async () => {
    const { users } = seed()

    const response = await api
      .as(users[OWNER].id)
      .delete(API_ROUTES.workspace().project().taskTemplates(UNKNOWN_ID))

    expect(response.status).toBe(404)
    expect(bus.isSilent()).toBe(true)
  })
})
