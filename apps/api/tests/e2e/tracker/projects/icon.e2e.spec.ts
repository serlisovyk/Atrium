import { randomUUID } from 'node:crypto'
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
import {
  AUDIT_EVENT_TYPE,
  ERROR_CODE,
  FILE_PURPOSE,
  projectResponseSchema,
  WORKSPACE_ROLE,
  type WorkspaceRole,
} from '@atrium/shared'
import { FILE_REMOVAL_QUEUE } from '@modules/platform/files/removal/file-removal.constants'
import { PROJECT_BUS_EVENT } from '@shared/constants'
import { createTestApp, type TestApp } from '@tests/support/app/create-test-app'
import { getFakeQueue } from '@tests/support/app/queues'
import { PROJECT_KEY } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addIconFile, giveProjectIcon } from '@tests/support/seed/files'
import { addProject, addProjectGuest } from '@tests/support/seed/projects'
import { addWorkspace, seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let harness: TestApp
let bus: BusSpy
let seeded: ReturnType<typeof seedTeam>
let project: ReturnType<typeof addProject>

beforeAll(async () => {
  harness = await createTestApp()
})

beforeEach(() => {
  resetFakePrisma()
  getFakeQueue(harness.app, FILE_REMOVAL_QUEUE).add.mockClear()
  bus = spyOnBus(harness.app)
  seeded = seedTeam()
  project = addProject(seeded.teamId, PROJECT_KEY, { name: 'Website' })
  addProjectGuest(project, seeded.users[GUEST].id)
})

afterEach(() => vi.restoreAllMocks())

afterAll(() => harness.app.close())

const queue = () => getFakeQueue(harness.app, FILE_REMOVAL_QUEUE)

const routes = (key = PROJECT_KEY) => API_ROUTES.workspace().project(key)

const idOf = (role: WorkspaceRole) => seeded.users[role].id

function set(fileId: unknown, role: WorkspaceRole = OWNER, key = PROJECT_KEY) {
  return harness.api.as(idOf(role)).put(routes(key).icon, { fileId })
}

function clear(role: WorkspaceRole = OWNER) {
  return harness.api.as(idOf(role)).delete(routes().icon)
}

const ownIcon = (role: WorkspaceRole = OWNER, fields = {}) =>
  addIconFile(seeded.teamId, {
    uploadedById: idOf(role),
    purpose: FILE_PURPOSE.PROJECT_ICON,
    ...fields,
  })

const releasedAtOf = (id: string) =>
  db.files.find((file) => file.id === id)?.releasedAt

function expectQueuedRemovalOf(fileId: string) {
  expect(queue().add).toHaveBeenCalledExactlyOnceWith(
    'remove-released-file',
    { fileId },
    { jobId: `remove-released-file-${fileId}` },
  )
}

describe('PUT /api/v1/workspaces/:slug/projects/:key/icon', () => {
  test.each([OWNER, ADMIN])('lets an %s set their own file', async (role) => {
    const file = ownIcon(role)

    const response = await set(file.id, role)

    expect(response.status).toBe(200)
    const parsed = projectResponseSchema.parse(response.body)
    expect(parsed.project.iconUrl).toContain(file.key)
    expect(project.iconFileId).toBe(file.id)
  })

  test('writes the record of a rename and announces the project', async () => {
    const file = ownIcon()

    await set(file.id)

    expect(db.auditEvents).toMatchObject([
      {
        type: AUDIT_EVENT_TYPE.PROJECT_RENAMED,
        actorId: idOf(OWNER),
        workspaceId: seeded.teamId,
        details: {
          projectId: project.id,
          key: PROJECT_KEY,
          from: 'Website',
          to: 'Website',
          icon: 'set',
        },
      },
    ])
    expect(bus.sent(PROJECT_BUS_EVENT.UPDATED)).toEqual([
      {
        workspaceId: seeded.teamId,
        project: expect.objectContaining({
          iconUrl: expect.stringContaining(file.key),
        }),
      },
    ])
  })

  test('releases the replaced file and queues its removal', async () => {
    const replaced = giveProjectIcon(project)
    const file = ownIcon()

    const response = await set(file.id)

    expect(response.status).toBe(200)
    expect(releasedAtOf(replaced.id)).toBeInstanceOf(Date)
    expectQueuedRemovalOf(replaced.id)
  })

  test('changes and announces nothing for the current file', async () => {
    const file = ownIcon()
    await set(file.id)
    db.auditEvents.length = 0
    bus.emitAsync.mockClear()

    const response = await set(file.id)

    expect(response.status).toBe(200)
    expect(projectResponseSchema.parse(response.body).project.iconUrl).toContain(
      file.key,
    )
    expect(db.auditEvents).toEqual([])
    expect(bus.isSilent()).toBe(true)
    expect(queue().add).not.toHaveBeenCalled()
  })

  test('answers 409 to the file of another project', async () => {
    const other = addProject(seeded.teamId, 'APP')
    const file = ownIcon()
    await set(file.id, OWNER, 'APP')

    const response = await set(file.id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.CONFLICT)
    expect(project.iconFileId).toBeNull()
    expect(other.iconFileId).toBe(file.id)
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const response = await set(ownIcon(role).id, role)

    expect(response.status).toBe(403)
    expect(project.iconFileId).toBeNull()
  })

  test('answers 409 for an archived project, which keeps its icon', async () => {
    const current = giveProjectIcon(project)
    project.archivedAt = new Date()

    const response = await set(ownIcon().id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.PROJECT_ARCHIVED)
    expect(project.iconFileId).toBe(current.id)
  })

  test.each([
    [
      'of another workspace',
      () => ownIcon(OWNER, { workspaceId: addWorkspace('other').id }),
    ],
    [
      'of another person',
      () => addIconFile(seeded.teamId, { purpose: 'project_icon' }),
    ],
    ['that was released', () => ownIcon(OWNER, { releasedAt: new Date() })],
  ])('answers 404 to a file %s and changes nothing', async (_, create) => {
    const response = await set(create().id)

    expect(response.status).toBe(404)
    expect(project.iconFileId).toBeNull()
  })

  test.each([
    [
      'of a workspace',
      { purpose: FILE_PURPOSE.WORKSPACE_ICON },
      ERROR_CODE.FILE_PURPOSE_MISMATCH,
    ],
    [
      'that is not confirmed',
      { status: 'pending' as const },
      ERROR_CODE.FILE_NOT_CONFIRMED,
    ],
  ])('answers 422 to a file %s', async (_, fields, code) => {
    const response = await set(ownIcon(OWNER, fields).id)

    expect(response.status).toBe(422)
    expect(errorCodeOf(response)).toBe(code)
  })

  test('answers 404 to a project that is not there', async () => {
    const response = await set(ownIcon().id, OWNER, 'NOPE')

    expect(response.status).toBe(404)
  })

  test.each([
    ['a file id that is not an id', 'logo', PROJECT_KEY],
    ['a malformed key', randomUUID(), 'toolong'],
  ])('answers 400 to %s', async (_, fileId, key) => {
    const response = await set(fileId, OWNER, key)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe(ERROR_CODE.VALIDATION_FAILED)
  })

  test('answers 401 without a token', async () => {
    const response = await harness.api.anonymous.put(routes().icon, {
      fileId: randomUUID(),
    })

    expect(response.status).toBe(401)
  })
})

describe('DELETE /api/v1/workspaces/:slug/projects/:key/icon', () => {
  test('clears the icon, records it, announces the project and queues', async () => {
    const file = giveProjectIcon(project)

    const response = await clear(ADMIN)

    expect(response.status).toBe(204)
    expect(project.iconFileId).toBeNull()
    expect(releasedAtOf(file.id)).toBeInstanceOf(Date)
    expect(db.auditEvents).toMatchObject([{ details: { icon: 'removed' } }])
    expect(bus.sent(PROJECT_BUS_EVENT.UPDATED)).toEqual([
      expect.objectContaining({
        project: expect.objectContaining({ iconUrl: null }),
      }),
    ])
    expectQueuedRemovalOf(file.id)
  })

  test('answers 204 without an icon and announces nothing', async () => {
    const response = await clear()

    expect(response.status).toBe(204)
    expect(db.auditEvents).toEqual([])
    expect(bus.isSilent()).toBe(true)
  })

  test.each([MEMBER, GUEST])('answers 403 to a %s', async (role) => {
    const file = giveProjectIcon(project)

    const response = await clear(role)

    expect(response.status).toBe(403)
    expect(project.iconFileId).toBe(file.id)
  })

  test('answers 401 without a token', async () => {
    const response = await harness.api.anonymous.delete(routes().icon)

    expect(response.status).toBe(401)
  })
})

describe('the icon of a deleted project', () => {
  test('is released and queued for removal', async () => {
    const file = giveProjectIcon(project)

    const response = await harness.api
      .as(idOf(OWNER))
      .delete(routes().root, { key: PROJECT_KEY })

    expect(response.status).toBe(204)
    expect(releasedAtOf(file.id)).toBeInstanceOf(Date)
    expect(queue().add).toHaveBeenCalledWith(
      'remove-released-file',
      { fileId: file.id },
      { jobId: `remove-released-file-${file.id}` },
    )
  })
})
