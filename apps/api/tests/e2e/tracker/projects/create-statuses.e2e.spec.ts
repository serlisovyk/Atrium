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
import { addProject, addStatus, listStatuses } from '@tests/support/seed/projects'
import { addWorkspace, join, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER } = WORKSPACE_ROLE

const PROJECTS_PATH = `/api/v1/workspaces/${TEAM_SLUG}/projects`

const WEBSITE = { name: 'Website', key: PROJECT_KEY }

const ENGLISH_STATUSES = [
  { name: 'Backlog', color: 'gray', category: 'backlog' },
  { name: 'To do', color: 'blue', category: 'unstarted' },
  { name: 'In progress', color: 'yellow', category: 'started' },
  { name: 'Review', color: 'purple', category: 'started' },
  { name: 'Done', color: 'green', category: 'done' },
  { name: 'Canceled', color: 'red', category: 'canceled' },
]

const UKRAINIAN_STATUSES = [
  { name: 'Беклог', color: 'gray', category: 'backlog' },
  { name: 'До виконання', color: 'blue', category: 'unstarted' },
  { name: 'В роботі', color: 'yellow', category: 'started' },
  { name: 'На перевірці', color: 'purple', category: 'started' },
  { name: 'Готово', color: 'green', category: 'done' },
  { name: 'Скасовано', color: 'red', category: 'canceled' },
]

let app: INestApplication
let jwtService: JwtService
let server: App

function create(userId: string, body: object = WEBSITE) {
  return sendAs(server, jwtService, 'post', userId, PROJECTS_PATH, body)
}

function describeStatus({ name, color, category }: (typeof db.statuses)[number]) {
  return { name, color, category }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the statuses of a new project', () => {
  test('are the Ukrainian set for an author with the uk language', async () => {
    const { users } = seedTeam()

    const response = await create(users[OWNER].id)

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(listStatuses(project.id).map(describeStatus)).toEqual(UKRAINIAN_STATUSES)
  })

  test('are the English set for an author with the en language', async () => {
    const { users } = seedTeam()

    const owner = db.users.find(({ id }) => id === users[OWNER].id)

    if (owner) owner.language = 'en'

    const response = await create(users[OWNER].id)

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(listStatuses(project.id).map(describeStatus)).toEqual(ENGLISH_STATUSES)
  })

  test('start with ranks that sort as plain strings', async () => {
    const { users } = seedTeam()

    const response = await create(users[OWNER].id)

    const { project } = projectResponseSchema.parse(response.body)

    const ranks = listStatuses(project.id).map(({ rank }) => rank)

    expect(ranks).toEqual(ranks.toSorted())
    expect(new Set(ranks).size).toBe(ranks.length)
  })

  test('are copied from another project of the workspace, in its order', async () => {
    const { teamId, users } = seedTeam()

    const source = addProject(teamId, 'OLD')

    addStatus(source.id, 'b', { name: 'Doing', category: 'started', color: 'pink' })
    addStatus(source.id, 'a', { name: 'Idea', category: 'backlog', color: 'blue' })
    addStatus(source.id, 'c', { name: 'Shipped', category: 'done', color: 'green' })

    const response = await create(users[OWNER].id, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    const { project } = projectResponseSchema.parse(response.body)

    expect(response.status).toBe(201)
    expect(listStatuses(project.id).map(describeStatus)).toEqual([
      { name: 'Idea', color: 'blue', category: 'backlog' },
      { name: 'Doing', color: 'pink', category: 'started' },
      { name: 'Shipped', color: 'green', category: 'done' },
    ])
  })

  test('are copied as new rows, and the source keeps its own', async () => {
    const { teamId, users } = seedTeam()

    const source = addProject(teamId, 'OLD')
    const original = addStatus(source.id, 'a', { category: 'done' })

    const response = await create(users[OWNER].id, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    const { project } = projectResponseSchema.parse(response.body)

    const [copy] = listStatuses(project.id)

    expect(copy?.id).not.toBe(original.id)
    expect(listStatuses(source.id)).toEqual([original])
  })

  test('are copied from an archived project too', async () => {
    const { teamId, users } = seedTeam()

    const source = addProject(teamId, 'OLD', {
      archivedAt: new Date('2026-12-01T10:00:00.000Z'),
    })

    addStatus(source.id, 'a', { name: 'Only', category: 'done' })

    const response = await create(users[OWNER].id, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    const { project } = projectResponseSchema.parse(response.body)

    expect(listStatuses(project.id).map(({ name }) => name)).toEqual(['Only'])
  })

  test.each([
    ['unknown', 'NOPE'],
    ['a malformed', 'old'],
  ])(
    'answers 400 for %s copyStatusesFrom, and stores nothing',
    async (_label, key) => {
      const { users } = seedTeam()

      const response = await create(users[OWNER].id, {
        ...WEBSITE,
        copyStatusesFrom: key,
      })

      const { error } = errorResponseSchema.parse(response.body)

      expect(response.status).toBe(400)
      expect(error.code).toBe('VALIDATION_FAILED')
      expect(error.details).toEqual({ copyStatusesFrom: 'INVALID' })
      expect(db.projects).toHaveLength(0)
      expect(db.statuses).toHaveLength(0)
      expect(db.auditEvents).toHaveLength(0)
    },
  )

  test('are never copied from a project of another workspace', async () => {
    const { users } = seedTeam()

    const { id: otherId } = addWorkspace('other')

    join(users[OWNER].id, otherId, OWNER)

    const foreign = addProject(otherId, 'OLD')

    addStatus(foreign.id, 'a', { name: 'Secret', category: 'done' })

    const response = await create(users[OWNER].id, {
      ...WEBSITE,
      copyStatusesFrom: 'OLD',
    })

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.details).toEqual({ copyStatusesFrom: 'INVALID' })
    expect(db.projects).toHaveLength(1)
    expect(db.statuses).toHaveLength(1)
  })
})
