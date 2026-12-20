import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  timeEntryResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID, PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { timeEntriesPath } from '@tests/support/paths/tasks'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let jwtService: JwtService
let server: App

function change(
  userId: string,
  entryId: string,
  body: object = { minutes: 45 },
  path = timeEntriesPath(1, `/${entryId}`),
) {
  return sendAs(server, jwtService, 'patch', userId, path, body)
}

function seedEntry(author: typeof OWNER | typeof ADMIN | typeof MEMBER) {
  const seeded = seedCommentedTask()

  const entry = addTimeEntry(seeded.task.id, seeded.users[author].id, {
    minutes: 30,
    note: 'First',
  })

  return { ...seeded, entry }
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('PATCH /api/v1/workspaces/:slug/projects/:key/tasks/:number/time-entries/:entryId', () => {
  test.each([OWNER, ADMIN, MEMBER])(
    'lets the %s author change their entry',
    async (role) => {
      const { users, entry } = seedEntry(role)

      const response = await change(users[role].id, entry.id, {
        date: '2026-12-10',
        minutes: 45,
        note: 'Second',
      })

      expect(response.status).toBe(200)
      expect(timeEntryResponseSchema.parse(response.body).entry).toMatchObject({
        id: entry.id,
        date: '2026-12-10',
        minutes: 45,
        note: 'Second',
      })
      expect(db.timeEntries[0]).toMatchObject({ minutes: 45, note: 'Second' })
    },
  )

  test('changes only the fields that were sent', async () => {
    const { users, entry } = seedEntry(MEMBER)

    await change(users[MEMBER].id, entry.id, { note: '' })

    expect(db.timeEntries[0]).toMatchObject({ minutes: 30, note: '' })
    expect(db.timeEntries[0]?.date.toISOString().slice(0, 10)).toBe('2026-12-11')
  })

  test.each([OWNER, ADMIN])(
    'answers 403 to the %s who is not the author',
    async (role) => {
      const { users, entry } = seedEntry(MEMBER)

      const response = await change(users[role].id, entry.id)

      expect(response.status).toBe(403)
      expect(errorResponseSchema.parse(response.body).error.code).toBe('FORBIDDEN')
      expect(db.timeEntries[0]?.minutes).toBe(30)
    },
  )

  test('answers 403 to a member on the entry of another member', async () => {
    const { users, entry } = seedEntry(ADMIN)

    const response = await change(users[MEMBER].id, entry.id)

    expect(response.status).toBe(403)
    expect(db.timeEntries[0]?.minutes).toBe(30)
  })

  test('lets a guest change their entry only while they are the assignee', async () => {
    const { users, project, task } = seedCommentedTask()

    addProjectGuest(project, users[GUEST].id)
    task.assigneeId = users[GUEST].id

    const entry = addTimeEntry(task.id, users[GUEST].id, { minutes: 30 })

    const allowed = await change(users[GUEST].id, entry.id)

    task.assigneeId = users[MEMBER].id

    const denied = await change(users[GUEST].id, entry.id, { minutes: 50 })

    expect([allowed.status, denied.status]).toEqual([200, 403])
    expect(db.timeEntries[0]?.minutes).toBe(45)
  })

  test('answers 200 and changes nothing when the body repeats the entry', async () => {
    const { users, entry } = seedEntry(MEMBER)

    const response = await change(users[MEMBER].id, entry.id, {
      date: '2026-12-11',
      minutes: 30,
      note: 'First',
    })

    expect(response.status).toBe(200)
    expect(db.timeEntries[0]?.updatedAt).toEqual(entry.updatedAt)
    expect(timeEntryResponseSchema.parse(response.body).entry.minutes).toBe(30)
  })

  test.each([
    ['is empty', {}],
    ['has zero minutes', { minutes: 0 }],
    ['has a bad day', { date: 'today' }],
    ['has a note over 500 characters', { note: 'a'.repeat(501) }],
  ])('answers 400 when the body %s', async (_name, body) => {
    const { users, entry } = seedEntry(MEMBER)

    const response = await change(users[MEMBER].id, entry.id, body)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'VALIDATION_FAILED',
    )
  })

  test('answers 400 for an entry id that is not a uuid', async () => {
    const { users } = seedEntry(MEMBER)

    const response = await change(users[MEMBER].id, 'one')

    expect(response.status).toBe(400)
  })

  test('answers 404 for an entry that does not exist and for one of another task', async () => {
    const { users, project, statuses, task } = seedEntry(MEMBER)

    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)

    const foreign = addTimeEntry(other.id, users[MEMBER].id)

    const missing = await change(users[MEMBER].id, UNKNOWN_ID)
    const ofOtherTask = await change(users[MEMBER].id, foreign.id)

    expect([missing.status, ofOtherTask.status]).toEqual([404, 404])
    expect(task.id).not.toBe(other.id)
  })

  test('answers 404 to a stranger, to a guest who was not added and for another workspace', async () => {
    const { users, entry } = seedEntry(MEMBER)

    const stranger = await change(addUser('Eve').id, entry.id)
    const guest = await change(users[GUEST].id, entry.id)
    const foreign = await change(
      users[MEMBER].id,
      entry.id,
      undefined,
      timeEntriesPath(1, `/${entry.id}`, PROJECT_KEY, 'other'),
    )

    expect([stranger.status, guest.status, foreign.status]).toEqual([404, 404, 404])
    expect(db.timeEntries[0]?.minutes).toBe(30)
  })

  test('answers 401 without a token', async () => {
    const { entry } = seedEntry(MEMBER)

    const response = await request(server)
      .patch(timeEntriesPath(1, `/${entry.id}`))
      .send({ minutes: 45 })

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project', async () => {
    const { users, project, entry } = seedEntry(MEMBER)

    project.archivedAt = new Date()

    const response = await change(users[MEMBER].id, entry.id)

    expect(response.status).toBe(409)
    expect(errorResponseSchema.parse(response.body).error.code).toBe(
      'PROJECT_ARCHIVED',
    )
    expect(db.timeEntries[0]?.minutes).toBe(30)
  })
})
