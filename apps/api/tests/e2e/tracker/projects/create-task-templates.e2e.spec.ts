import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { projectResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addProject } from '@tests/support/seed/projects'
import { addTaskTemplate } from '@tests/support/seed/task-templates'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the task templates of a new project', () => {
  test('are not copied with the statuses and the labels of another project', async () => {
    const { teamId, users } = seedTeam(TEAM_SLUG)

    const source = addProject(teamId, 'OLD')

    addTaskTemplate(source.id, 'Bug')

    const response = await sendAs(
      server,
      jwtService,
      'post',
      users[OWNER].id,
      `/api/v1/workspaces/${TEAM_SLUG}/projects`,
      { name: 'Website', key: PROJECT_KEY, copyStatusesFrom: 'OLD' },
    )

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(db.taskTemplates.map(({ projectId }) => projectId)).toEqual([source.id])
    expect(project.key).toBe(PROJECT_KEY)
  })
})
