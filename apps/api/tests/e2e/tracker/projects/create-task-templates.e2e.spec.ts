import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { projectResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addProject } from '@tests/support/seed/projects'
import { addTaskTemplate } from '@tests/support/seed/task-templates'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('POST /api/v1/workspaces/:slug/projects, the task templates of a new project', () => {
  test('are not copied with the statuses and the labels of another project', async () => {
    const { teamId, users } = seedTeam()

    const source = addProject(teamId, 'OLD')

    addTaskTemplate(source.id, 'Bug')

    const response = await api
      .as(users[OWNER].id)
      .post(API_ROUTES.workspace().projects, {
        name: 'Website',
        key: PROJECT_KEY,
        copyStatusesFrom: 'OLD',
      })

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(db.taskTemplates.map(({ projectId }) => projectId)).toEqual([source.id])
    expect(project.key).toBe(PROJECT_KEY)
  })
})
