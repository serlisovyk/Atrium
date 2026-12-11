import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { projectResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { db, resetFakePrisma } from '../../../support/fake-prisma'
import { sendAs } from '../../../support/requests'
import { addProject, addTaskTemplate, seedTeam } from '../../../support/seed'
import { createTestApp } from '../../../support/test-app'

const { OWNER } = WORKSPACE_ROLE

const SLUG = 'team'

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
    const { teamId, users } = seedTeam(SLUG)

    const source = addProject(teamId, 'OLD')

    addTaskTemplate(source.id, 'Bug')

    const response = await sendAs(
      server,
      jwtService,
      'post',
      users[OWNER].id,
      `/api/v1/workspaces/${SLUG}/projects`,
      { name: 'Website', key: 'WEB', copyStatusesFrom: 'OLD' },
    )

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(db.taskTemplates.map(({ projectId }) => projectId)).toEqual([source.id])
    expect(project.key).toBe('WEB')
  })
})
