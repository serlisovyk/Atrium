import { describe, expect, test } from 'vitest'
import { taskAttachmentRemovedEventSchema } from '@/realtime/schemas'
import {
  createTaskAttachmentRequestSchema,
  taskAttachmentSchema,
} from './task-attachment.schemas'
import { taskEventChangeSchema } from './task-event.schemas'
import { taskFeedResponseSchema } from './task-feed.schemas'

const ID = '0197d6a0-0000-7000-8000-000000000001'

const NOW = '2026-12-22T10:00:00.000Z'

const attachment = {
  id: ID,
  name: 'план.png',
  mime: 'image/webp',
  size: 10,
  createdBy: { id: ID, name: 'Ada', avatarUrl: null },
  createdAt: NOW,
  url: 'https://storage.example.com/a',
  previewUrl: null,
  expiresAt: NOW,
}

describe('task attachment schemas', () => {
  test('reads an attachment, one of a deleted account too', () => {
    expect(taskAttachmentSchema.parse(attachment)).toEqual(attachment)
    expect(
      taskAttachmentSchema.safeParse({ ...attachment, createdBy: null }).success,
    ).toBe(true)
  })

  test('asks for the id of a file', () => {
    expect(createTaskAttachmentRequestSchema.safeParse({}).success).toBe(false)
    expect(
      createTaskAttachmentRequestSchema.safeParse({ fileId: 'nope' }).success,
    ).toBe(false)
  })

  test.each([
    { type: 'attachment_added', before: null, after: { name: 'a.pdf' } },
    { type: 'attachment_removed', before: { name: 'a.pdf' }, after: null },
  ])('reads the event $type, stored and in the feed', (change) => {
    expect(taskEventChangeSchema.parse(change)).toEqual(change)

    const item = { kind: 'event', id: ID, createdAt: NOW, actor: null, ...change }

    expect(
      taskFeedResponseSchema.parse({ items: [item], nextCursor: null }).items,
    ).toEqual([item])
  })

  test('names the removed attachment in its event', () => {
    const event = {
      originId: null,
      projectId: ID,
      taskId: ID,
      attachmentId: ID,
    }

    expect(taskAttachmentRemovedEventSchema.parse(event)).toEqual(event)
  })
})
