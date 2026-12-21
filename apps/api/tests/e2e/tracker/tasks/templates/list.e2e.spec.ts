import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskTemplatesResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY, UNKNOWN_ID } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addLabel, addProject, addProjectGuest } from '@tests/support/seed/projects'
import {
  addTaskTemplate,
  addTaskTemplateLabel,
} from '@tests/support/seed/task-templates'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const FIRST_ID = UNKNOWN_ID

const SECOND_ID = '0195d6c0-0000-7000-8000-000000000002'

let app: INestApplication
let api: ApiClient

function seedProject() {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY)

  return { teamId, users, project }
}

function list(
  userId: string,
  path = API_ROUTES.workspace().project().taskTemplates(),
) {
  return api.as(userId).get(path)
}

function namesOf(body: unknown) {
  return taskTemplatesResponseSchema.parse(body).templates.map(({ name }) => name)
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('GET /api/v1/workspaces/:slug/projects/:key/task-templates', () => {
  test('answers an empty list for a project without templates', async () => {
    const { users } = seedProject()

    const response = await list(users[OWNER].id)

    expect(response.status).toBe(200)
    expect(taskTemplatesResponseSchema.parse(response.body)).toEqual({
      templates: [],
    })
  })

  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s read the templates',
    async (role) => {
      const { users, project } = seedProject()

      addTaskTemplate(project.id, 'Bug')

      const response = await list(users[role].id)

      expect(response.status).toBe(200)
      expect(namesOf(response.body)).toEqual(['Bug'])
    },
  )

  test('lets a guest of the project read the templates', async () => {
    const { users, project } = seedProject()

    addProjectGuest(project, users[GUEST].id)
    addTaskTemplate(project.id, 'Bug')

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(200)
  })

  test('answers the fields of a template with its labels in ascending order', async () => {
    const { users, project } = seedProject()

    const first = addLabel(project.id, 'a', { id: FIRST_ID })
    const second = addLabel(project.id, 'b', { id: SECOND_ID })

    const template = addTaskTemplate(project.id, 'Bug', {
      titlePrefix: 'Bug:',
      description: 'Steps',
      priority: 'high',
      estimateMinutes: 60,
      points: 3,
    })

    addTaskTemplateLabel(template.id, second.id)
    addTaskTemplateLabel(template.id, first.id)

    const response = await list(users[OWNER].id)

    expect(taskTemplatesResponseSchema.parse(response.body).templates).toEqual([
      {
        id: template.id,
        name: 'Bug',
        titlePrefix: 'Bug:',
        description: 'Steps',
        labelIds: [first.id, second.id],
        priority: 'high',
        estimateMinutes: 60,
        points: 3,
      },
    ])
  })

  test('orders the templates by name without regard to case', async () => {
    const { users, project } = seedProject()

    addTaskTemplate(project.id, 'review')
    addTaskTemplate(project.id, 'Bug')
    addTaskTemplate(project.id, 'Lab')

    const response = await list(users[OWNER].id)

    expect(namesOf(response.body)).toEqual(['Bug', 'Lab', 'review'])
  })

  test('lists only the templates of the project', async () => {
    const { teamId, users, project } = seedProject()

    const other = addProject(teamId, 'OTH')

    addTaskTemplate(project.id, 'Bug')
    addTaskTemplate(other.id, 'Review')

    const response = await list(users[OWNER].id)

    expect(namesOf(response.body)).toEqual(['Bug'])
  })

  test('lists the templates of an archived project', async () => {
    const { teamId, users } = seedProject()

    const old = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addTaskTemplate(old.id, 'Bug')

    const response = await list(
      users[OWNER].id,
      API_ROUTES.workspace().project('OLD').taskTemplates(),
    )

    expect(response.status).toBe(200)
    expect(namesOf(response.body)).toEqual(['Bug'])
  })

  test('answers 404 to a guest who is not in the project', async () => {
    const { users, project } = seedProject()

    addTaskTemplate(project.id, 'Bug')

    const response = await list(users[GUEST].id)

    expect(response.status).toBe(404)
  })

  test('answers 404 to someone outside the workspace', async () => {
    seedProject()

    const response = await list(addUser('Stan').id)

    expect(response.status).toBe(404)
  })

  test('answers 404 for the project of another workspace', async () => {
    const { users } = seedProject()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addProject(otherId, 'FOR')

    addTaskTemplate(foreign.id, 'Bug')

    const response = await list(
      users[OWNER].id,
      API_ROUTES.workspace().project('FOR').taskTemplates(),
    )

    expect(response.status).toBe(404)
  })

  test('answers 400 for a key that is not valid', async () => {
    const { users } = seedProject()

    const response = await list(
      users[OWNER].id,
      API_ROUTES.workspace().project('web').taskTemplates(),
    )

    expect(response.status).toBe(400)
  })

  test('answers 401 without a token', async () => {
    seedProject()

    const response = await api.anonymous.get(
      API_ROUTES.workspace().project().taskTemplates(),
    )

    expect(response.status).toBe(401)
  })
})
