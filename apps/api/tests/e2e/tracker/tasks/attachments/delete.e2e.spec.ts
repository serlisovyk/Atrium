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
import { WORKSPACE_ROLE } from '@atrium/shared'
import { FILE_REMOVAL_QUEUE } from '@modules/platform/files/removal/file-removal.constants'
import { TASK_ATTACHMENT_BUS_EVENT } from '@shared/constants'
import { createTestApp } from '@tests/support/app/create-test-app'
import { getFakeQueue } from '@tests/support/app/queues'
import { UNKNOWN_ID } from '@tests/support/constants'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { spyOnBus, type BusSpy } from '@tests/support/fakes/bus-events'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { errorCodeOf } from '@tests/support/http/error-code'
import { addAttachedFile } from '@tests/support/seed/attachments'
import { addProjectGuest } from '@tests/support/seed/projects'
import { addTask, seedCommentedTask, taskEventsOf } from '@tests/support/seed/tasks'

const { OWNER, ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

let app: INestApplication
let api: ApiClient
let bus: BusSpy

function remove(userId: string, id: string) {
  return api
    .as(userId)
    .delete(API_ROUTES.workspace().project().task().attachments(id))
}

function seedAttachment(
  author: typeof OWNER | typeof MEMBER | typeof GUEST = MEMBER,
) {
  const seeded = seedCommentedTask()
  addProjectGuest(seeded.project, seeded.users[GUEST].id)

  const attached = addAttachedFile(
    seeded.teamId,
    seeded.task.id,
    seeded.users[author].id,
  )

  return { ...seeded, ...attached }
}

beforeAll(async () => {
  ;({ app, api } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  bus = spyOnBus(app)
  getFakeQueue(app, FILE_REMOVAL_QUEUE).add.mockClear()
})

afterEach(() => vi.restoreAllMocks())

describe('DELETE /api/v1/workspaces/:slug/projects/:key/tasks/:number/attachments/:attachmentId', () => {
  test.each([
    [MEMBER, MEMBER],
    [GUEST, GUEST],
    [MEMBER, OWNER],
    [MEMBER, ADMIN],
    [OWNER, MEMBER],
    [GUEST, MEMBER],
  ] as const)(
    'lets the attachment of a %s be removed by a %s',
    async (author, caller) => {
      const { users, project, task, file, attachment } = seedAttachment(author)

      const response = await remove(users[caller].id, attachment.id)

      expect(response.status).toBe(204)
      expect(db.taskAttachments).toEqual([])
      expect(file.releasedAt).toEqual(expect.any(Date))
      expect(getFakeQueue(app, FILE_REMOVAL_QUEUE).add).toHaveBeenCalledWith(
        'remove-released-file',
        { fileId: file.id },
        expect.anything(),
      )
      expect(taskEventsOf(task.id)).toEqual([
        {
          type: 'attachment_removed',
          actorId: users[caller].id,
          before: { name: 'план.pdf' },
          after: null,
        },
      ])
      expect(bus.sent(TASK_ATTACHMENT_BUS_EVENT.REMOVED)).toEqual([
        { projectId: project.id, taskId: task.id, attachmentId: attachment.id },
      ])
    },
  )

  test('answers 403 to a guest for the attachment of someone else', async () => {
    const { users, file, attachment } = seedAttachment(MEMBER)

    const response = await remove(users[GUEST].id, attachment.id)

    expect(response.status).toBe(403)
    expect(errorCodeOf(response)).toBe('FORBIDDEN')
    expect(db.taskAttachments).toHaveLength(1)
    expect(file.releasedAt).toBeNull()
    expect(bus.isSilent()).toBe(true)
  })

  test('answers 404 for an unknown attachment and one of another task', async () => {
    const { teamId, users, project, statuses, attachment } = seedAttachment()
    const other = addTask(project, statuses[0]?.id ?? '', users[OWNER].id)
    const elsewhere = addAttachedFile(teamId, other.id, users[OWNER].id)

    expect((await remove(users[OWNER].id, UNKNOWN_ID)).status).toBe(404)
    expect((await remove(users[OWNER].id, elsewhere.attachment.id)).status).toBe(404)
    expect(db.taskAttachments.map(({ id }) => id)).toEqual([
      attachment.id,
      elsewhere.attachment.id,
    ])
  })

  test('refuses an archived project', async () => {
    const { users, project, attachment } = seedAttachment()
    project.archivedAt = new Date()

    const response = await remove(users[MEMBER].id, attachment.id)

    expect(response.status).toBe(409)
    expect(errorCodeOf(response)).toBe('PROJECT_ARCHIVED')
  })

  test('answers 400 for an id that is not a uuid and 401 without a token', async () => {
    const { users } = seedAttachment()
    const path = API_ROUTES.workspace().project().task().attachments(UNKNOWN_ID)

    expect((await remove(users[MEMBER].id, 'nope')).status).toBe(400)
    expect((await api.anonymous.delete(path)).status).toBe(401)
  })
})
