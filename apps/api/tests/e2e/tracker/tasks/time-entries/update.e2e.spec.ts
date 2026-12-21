import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { timeEntryResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addTask, seedCommentedTask } from '@tests/support/seed/tasks'
import { addTimeEntry } from '@tests/support/seed/time'
import { addUser } from '@tests/support/seed/users'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient

function change(
  userId: string,
  entryId: string,
  body: object = { minutes: 45 },
  path = API_ROUTES.workspace().project().task(1).timeEntries(entryId),
) {
  return api.as(userId).patch(path, body)
}

function seedEntry(author: typeof OWNER | typeof ADMIN | typeof MEMBER) {
  const commentedTask = seedCommentedTask()

  const entry = addTimeEntry(commentedTask.task.id, commentedTask.users[author].id, {
    minutes: 30,
    note: 'First',
  })

  return { ...commentedTask, entry }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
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
      expect(errorCodeOf(response)).toBe('FORBIDDEN')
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
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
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
      API_ROUTES.workspace('other').project().task(1).timeEntries(entry.id),
    )

    expect([stranger.status, guest.status, foreign.status]).toEqual([404, 404, 404])
    expect(db.timeEntries[0]?.minutes).toBe(30)
  })

  test('answers 401 without a token', async () => {
    const { entry } = seedEntry(MEMBER)

    const response = await api.anonymous.patch(
      API_ROUTES.workspace().project().task(1).timeEntries(entry.id),
      { minutes: 45 },
    )

    expect(response.status).toBe(401)
  })

  test('answers 409 PROJECT_ARCHIVED for an archived project', async () => {
    const { users, project, entry } = seedEntry(MEMBER)

    project.archivedAt = new Date()

    const response = await change(users[MEMBER].id, entry.id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
    expect(db.timeEntries[0]?.minutes).toBe(30)
  })
})
