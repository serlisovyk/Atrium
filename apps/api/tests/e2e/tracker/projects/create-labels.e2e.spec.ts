import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  projectResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { addLabel, addProject, addStatus } from '@tests/support/seed/projects'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER } = WORKSPACE_ROLE

const PROJECTS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/projects`

const WEBSITE = { name: 'Website', key: PROJECT_KEY }

let app: INestApplication
let jwtService: JwtService
let server: App

function create(userId: string, body: object = WEBSITE) {
  return sendAs(server, jwtService, 'post', userId, PROJECTS_PATH, body)
}

function labelsOf(projectId: string) {
  return db.labels
    .filter((label) => label.projectId === projectId)
    .map(({ name, nameKey, color }) => ({ name, nameKey, color }))
    .toSorted((first, second) => first.nameKey.localeCompare(second.nameKey))
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the labels of a new project', () => {
  test('are none without copyStatusesFrom', async () => {
    const { teamId, users } = seedTeam()

    const source = addProject(teamId, 'OLD')

    addLabel(source.id, 'bug')

    const response = await create(users[OWNER].id)

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(labelsOf(project.id)).toEqual([])
  })

  test('are copied with the statuses from another project of the workspace', async () => {
    const { teamId, users } = seedTeam()

    const source = addProject(teamId, 'OLD')

    addStatus(source.id, 'a', { category: 'done' })
    addLabel(source.id, 'bug', { color: 'red' })
    addLabel(source.id, 'Design', { color: 'purple' })

    const response = await create(users[OWNER].id, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(labelsOf(project.id)).toEqual([
      { name: 'bug', nameKey: 'bug', color: 'red' },
      { name: 'Design', nameKey: 'design', color: 'purple' },
    ])
  })

  test('are copied as new rows, and the source keeps its own', async () => {
    const { teamId, users } = seedTeam()

    const source = addProject(teamId, 'OLD')

    const original = addLabel(source.id, 'bug')

    const response = await create(users[OWNER].id, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    const { project } = projectResponseSchema.parse(response.body)

    const copy = db.labels.find(({ projectId }) => projectId === project.id)

    expect(copy).toBeDefined()
    expect(copy?.id).not.toBe(original.id)
    expect(db.labels.filter(({ projectId }) => projectId === source.id)).toEqual([
      original,
    ])
  })

  test('are copied from an archived project too', async () => {
    const { teamId, users } = seedTeam()

    const source = addProject(teamId, 'OLD', { archivedAt: new Date() })

    addLabel(source.id, 'bug')

    const response = await create(users[OWNER].id, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    const { project } = projectResponseSchema.parse(response.body)

    expect(labelsOf(project.id)).toHaveLength(1)
  })

  test('are never copied from a project of another workspace, and nothing is stored', async () => {
    const { users } = seedTeam()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addProject(otherId, 'OLD')

    addLabel(foreign.id, 'secret')

    const response = await create(users[OWNER].id, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.details).toEqual({ copyStatusesFrom: 'INVALID' })
    expect(db.labels).toHaveLength(1)
  })
})
