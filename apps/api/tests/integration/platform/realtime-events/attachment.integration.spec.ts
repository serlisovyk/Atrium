import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  TAB_ID_HEADER,
  taskAttachmentEventSchema,
  taskAttachmentRemovedEventSchema,
  taskAttachmentResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import {
  createRealtimeHarness,
  next,
  routesOf,
  TAB_ID,
  type Scene,
} from '@tests/support/realtime/harness'

const harness = createRealtimeHarness('@realtime-attachment-events-integration.test')

const { createScene, createTask } = harness

beforeAll(harness.start)

afterEach(harness.disconnectAll)

afterAll(harness.stop)

async function seedFile({ team }: Scene, prisma: PrismaService) {
  const id = crypto.randomUUID()

  await prisma.db.file.create({
    data: {
      id,
      workspaceId: team.id,
      uploadedById: team.owner.id,
      purpose: 'attachment',
      key: `workspaces/${team.id}/${id}`,
      name: 'notes.txt',
      mime: 'text/plain',
      size: 1,
      status: 'ready',
    },
  })

  return id
}

describe('attachment events', () => {
  test('an addition and a removal reach the project room', async () => {
    const scene = await createScene()
    const task = await createTask(scene)
    const fileId = await seedFile(scene, harness.prisma)
    const route = routesOf(scene).task(task.number)

    const added = next(
      scene.projectSocket,
      SOCKET_EVENT.ATTACHMENT_ADDED,
      taskAttachmentEventSchema,
    )

    const response = await harness.api
      .as(scene.team.owner)
      .post(route.attachments(), { fileId })
      .set(TAB_ID_HEADER, TAB_ID)

    const { attachment } = taskAttachmentResponseSchema.parse(response.body)

    await expect(added).resolves.toMatchObject({
      originId: TAB_ID,
      projectId: scene.projectId,
      taskId: task.id,
      attachment: { id: attachment.id, name: 'notes.txt' },
    })

    const removed = next(
      scene.projectSocket,
      SOCKET_EVENT.ATTACHMENT_REMOVED,
      taskAttachmentRemovedEventSchema,
    )

    await harness.api
      .as(scene.team.owner)
      .delete(route.attachments(attachment.id))
      .set(TAB_ID_HEADER, TAB_ID)

    await expect(removed).resolves.toEqual({
      originId: TAB_ID,
      projectId: scene.projectId,
      taskId: task.id,
      attachmentId: attachment.id,
    })
  })
})
