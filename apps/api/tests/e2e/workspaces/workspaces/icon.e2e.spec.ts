import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  AUDIT_EVENT_TYPE,
  ERROR_CODE,
  FILE_PURPOSE,
  WORKSPACE_ROLE,
  workspaceResponseSchema,
  type WorkspaceRole,
} from '@atrium/shared'
import { FILE_REMOVAL_QUEUE } from '@modules/platform/files/removal/file-removal.constants'
import { createTestApp, type TestApp } from '@tests/support/app/create-test-app'
import { getFakeQueue } from '@tests/support/app/queues'
import { TEAM_SLUG } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addIconFile, giveWorkspaceIcon } from '@tests/support/seed/files'
import { addWorkspace, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let harness: TestApp
let seeded: ReturnType<typeof seedTeam>

beforeAll(async () => {
  harness = await createTestApp()
})

beforeEach(() => {
  resetFakePrisma()
  getFakeQueue(harness.app, FILE_REMOVAL_QUEUE).add.mockClear()
  seeded = seedTeam()
})

afterAll(() => harness.app.close())

const queue = () => getFakeQueue(harness.app, FILE_REMOVAL_QUEUE)

const path = () => API_ROUTES.workspace(TEAM_SLUG).icon

const idOf = (role: WorkspaceRole) => seeded.users[role].id

function set(fileId: unknown, role: WorkspaceRole = OWNER) {
  return harness.api.as(idOf(role)).put(path(), { fileId })
}

function clear(role: WorkspaceRole = OWNER) {
  return harness.api.as(idOf(role)).delete(path())
}

const ownIcon = (role: WorkspaceRole = OWNER, fields = {}) =>
  addIconFile(seeded.teamId, { uploadedById: idOf(role), ...fields })

const iconOf = () => db.workspaces.find(({ id }) => id === seeded.teamId)?.iconFileId

const releasedAtOf = (id: string) =>
  db.files.find((file) => file.id === id)?.releasedAt

function auditDetails() {
  return db.auditEvents.map(({ type, actorId, workspaceId, details }) => ({
    type,
    actorId,
    workspaceId,
    details,
  }))
}

function expectQueuedRemovalOf(fileId: string) {
  expect(queue().add).toHaveBeenCalledExactlyOnceWith(
    'remove-released-file',
    { fileId },
    { jobId: `remove-released-file-${fileId}` },
  )
}

describe('PUT /api/v1/workspaces/:slug/icon', () => {
  test.each([OWNER, ADMIN])('lets an %s set their own file', async (role) => {
    const file = ownIcon(role)

    const response = await set(file.id, role)

    expect(response.status).toBe(200)
    const { workspace } = workspaceResponseSchema.parse(response.body)
    expect(workspace).toMatchObject({
      role,
      iconUrl: expect.stringContaining(file.key),
    })
    expect(iconOf()).toBe(file.id)
    expect(queue().add).not.toHaveBeenCalled()
  })

  test('writes the record of a rename that keeps the name', async () => {
    await set(ownIcon().id)

    expect(auditDetails()).toEqual([
      {
        type: AUDIT_EVENT_TYPE.WORKSPACE_RENAMED,
        actorId: idOf(OWNER),
        workspaceId: seeded.teamId,
        details: { from: TEAM_SLUG, to: TEAM_SLUG, icon: 'set' },
      },
    ])
  })

  test('releases the replaced file and queues its removal', async () => {
    const replaced = giveWorkspaceIcon(seeded.teamId)
    const file = ownIcon()

    const response = await set(file.id)

    expect(response.status).toBe(200)
    expect(iconOf()).toBe(file.id)
    expect(releasedAtOf(replaced.id)).toBeInstanceOf(Date)
    expect(releasedAtOf(file.id)).toBeNull()
    expectQueuedRemovalOf(replaced.id)
  })

  test('changes nothing for the file that is already the icon', async () => {
    const file = ownIcon()
    await set(file.id)
    db.auditEvents.length = 0

    const response = await set(file.id)

    expect(response.status).toBe(200)
    expect(iconOf()).toBe(file.id)
    expect(releasedAtOf(file.id)).toBeNull()
    expect(db.auditEvents).toEqual([])
    expect(queue().add).not.toHaveBeenCalled()
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const response = await set(ownIcon(role).id, role)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.FORBIDDEN)
    expect(iconOf()).toBeNull()
  })

  test.each([
    [
      'of another workspace',
      () => ownIcon(OWNER, { workspaceId: addWorkspace('other').id }),
    ],
    ['of another person', () => addIconFile(seeded.teamId)],
    [
      'of an account',
      () => ownIcon(OWNER, { workspaceId: null, purpose: FILE_PURPOSE.AVATAR }),
    ],
    ['that was released', () => ownIcon(OWNER, { releasedAt: new Date() })],
    ['that is not there', () => ({ id: randomUUID() })],
  ])('answers 404 to a file %s and changes nothing', async (_, create) => {
    const current = giveWorkspaceIcon(seeded.teamId)

    const response = await set(create().id)

    expect(response.status).toBe(404)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.NOT_FOUND)
    expect(iconOf()).toBe(current.id)
    expect(releasedAtOf(current.id)).toBeNull()
    expect(db.auditEvents).toEqual([])
  })

  test.each([
    [
      'of a project',
      { purpose: FILE_PURPOSE.PROJECT_ICON },
      ERROR_CODE.FILE_PURPOSE_MISMATCH,
    ],
    [
      'that is not confirmed',
      { status: 'pending' as const },
      ERROR_CODE.FILE_NOT_CONFIRMED,
    ],
  ])('answers 422 to a file %s and changes nothing', async (_, fields, code) => {
    const response = await set(ownIcon(OWNER, fields).id)

    expect(response.status).toBe(422)
    expect(errorCodeOf(response)).toBe(code)
    expect(iconOf()).toBeNull()
  })

  test.each([undefined, 'logo', 7])(
    'answers 400 to the file id %s',
    async (fileId) => {
      const response = await set(fileId)

      expect(response.status).toBe(400)
      expect(errorCodeOf(response)).toBe(ERROR_CODE.VALIDATION_FAILED)
    },
  )

  test('answers 401 without a token', async () => {
    const response = await harness.api.anonymous.put(path(), {
      fileId: randomUUID(),
    })

    expect(response.status).toBe(401)
  })

  test('answers 404 to a person outside the workspace', async () => {
    addWorkspace('other')

    const response = await harness.api
      .as(idOf(OWNER))
      .put(API_ROUTES.workspace('other').icon, { fileId: ownIcon().id })

    expect(response.status).toBe(404)
  })
})

describe('DELETE /api/v1/workspaces/:slug/icon', () => {
  test('clears the icon, releases the file, records it and queues the removal', async () => {
    const file = giveWorkspaceIcon(seeded.teamId)

    const response = await clear(ADMIN)

    expect(response.status).toBe(204)
    expect(iconOf()).toBeNull()
    expect(releasedAtOf(file.id)).toBeInstanceOf(Date)
    expect(auditDetails()).toMatchObject([{ details: { icon: 'removed' } }])
    expectQueuedRemovalOf(file.id)
  })

  test('answers 204 without an icon and records nothing', async () => {
    const response = await clear()

    expect(response.status).toBe(204)
    expect(db.auditEvents).toEqual([])
    expect(queue().add).not.toHaveBeenCalled()
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const file = giveWorkspaceIcon(seeded.teamId)

    const response = await clear(role)

    expect(response.status).toBe(403)
    expect(iconOf()).toBe(file.id)
  })

  test('answers 401 without a token', async () => {
    const response = await harness.api.anonymous.delete(path())

    expect(response.status).toBe(401)
  })
})
