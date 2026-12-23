import type { INestApplication } from '@nestjs/common'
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
  TASK_ATTACHMENTS_MAX,
  taskAttachmentResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { TASK_ATTACHMENT_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addAttachedFile, addUploadedFile } from '@tests/support/seed/attachments'
import { addProjectGuest } from '@tests/support/seed/projects'
import {
  seedCommentedTask,
  taskEventsOf,
  TRASHED_AT,
} from '@tests/support/seed/tasks'
import { seedTeam } from '@tests/support/seed/workspaces'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const route = API_ROUTES.workspace().project().task().attachments()

let app: INestApplication
let api: ApiClient
let bus: BusSpy

function attach(userId: string, fileId: unknown, path = route) {
  return api.as(userId).post(path, { fileId })
}

function seedUpload(role: typeof OWNER | typeof MEMBER | typeof GUEST = MEMBER) {
  const seeded = seedCommentedTask()
  const userId = seeded.users[role].id
  const file = addUploadedFile(seeded.teamId, userId)

  return { ...seeded, userId, file }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  bus = spyOnBus(app)
})

afterEach(() => vi.restoreAllMocks())

describe('POST /api/v1/workspaces/:slug/projects/:key/tasks/:number/attachments', () => {
  test.each([OWNER, MEMBER, GUEST])(
    'attaches the file of a %s, records it and announces it',
    async (role) => {
      const { users, project, task, userId, file } = seedUpload(role)
      addProjectGuest(project, users[GUEST].id)

      const response = await attach(userId, file.id)

      const { attachment } = taskAttachmentResponseSchema.parse(response.body)

      expect(response.status).toBe(201)
      expect(attachment).toMatchObject({
        name: 'план.pdf',
        mime: 'application/pdf',
        size: 2048,
        createdBy: { id: userId },
        previewUrl: null,
      })
      expect(db.taskAttachments).toEqual([
        expect.objectContaining({
          id: attachment.id,
          taskId: task.id,
          fileId: file.id,
          createdById: userId,
        }),
      ])
      expect(db.files[0]?.attachedAt).toEqual(expect.any(Date))
      expect(taskEventsOf(task.id)).toEqual([
        {
          type: 'attachment_added',
          actorId: userId,
          before: null,
          after: { name: 'план.pdf' },
        },
      ])
      expect(bus.sent(TASK_ATTACHMENT_BUS_EVENT.ADDED)).toEqual([
        { projectId: project.id, taskId: task.id, attachment },
      ])
    },
  )

  test.each([
    ['of another caller', { uploadedById: UNKNOWN_ID }, 404, 'NOT_FOUND'],
    ['of another workspace', { workspaceId: UNKNOWN_ID }, 404, 'NOT_FOUND'],
    ['that was released', { releasedAt: new Date() }, 404, 'NOT_FOUND'],
    ['of an icon', { purpose: 'project_icon' }, 422, 'FILE_PURPOSE_MISMATCH'],
    ['of a text', { purpose: 'text_image' }, 422, 'FILE_PURPOSE_MISMATCH'],
    ['not confirmed', { status: 'pending' }, 422, 'FILE_NOT_CONFIRMED'],
  ] as const)('refuses a file %s', async (_, changes, status, code) => {
    const { userId, file } = seedUpload()
    Object.assign(file, changes)

    const response = await attach(userId, file.id)

    expect(response.status).toBe(status)
    expect(errorCodeOf(response)).toBe(code)
    expect(db.taskAttachments).toEqual([])
    expect(bus.isSilent()).toBe(true)
  })

  test('refuses a file that is attached already', async () => {
    const { teamId, task, userId } = seedUpload()
    const { file } = addAttachedFile(teamId, task.id, userId)

    const response = await attach(userId, file.id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('CONFLICT')
    expect(db.taskAttachments).toHaveLength(1)
  })

  test('refuses the file over the limit of a task', async () => {
    const { teamId, task, userId, file } = seedUpload()

    Array.from({ length: TASK_ATTACHMENTS_MAX }, () =>
      addAttachedFile(teamId, task.id, userId),
    )

    const response = await attach(userId, file.id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('TASK_ATTACHMENTS_LIMIT')
    expect(db.taskAttachments).toHaveLength(TASK_ATTACHMENTS_MAX)
  })

  test('refuses an archived project', async () => {
    const { project, userId, file } = seedUpload()
    project.archivedAt = new Date()

    const response = await attach(userId, file.id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 404 for a task in the trash and to a guest without access', async () => {
    const { users, task, userId, file } = seedUpload()

    expect((await attach(users[GUEST].id, file.id)).status).toBe(404)

    task.deletedAt = TRASHED_AT

    expect((await attach(userId, file.id)).status).toBe(404)
    expect(db.taskAttachments).toEqual([])
  })

  test('answers 404 to a stranger and for another project', async () => {
    const { userId, file } = seedUpload()
    const stranger = seedTeam('other').users[ADMIN].id
    const elsewhere = API_ROUTES.workspace().project('NO').task().attachments()

    expect((await attach(stranger, file.id)).status).toBe(404)
    expect((await attach(userId, file.id, elsewhere)).status).toBe(404)
  })

  test.each([undefined, 'nope'])('answers 400 for the file id %s', async (id) => {
    const { userId } = seedUpload()

    const response = await attach(userId, id)

    expect(response.status).toBe(400)
    expect(errorCodeOf(response)).toBe('VALIDATION_FAILED')
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.post(route, { fileId: UNKNOWN_ID })

    expect(response.status).toBe(401)
  })
})
