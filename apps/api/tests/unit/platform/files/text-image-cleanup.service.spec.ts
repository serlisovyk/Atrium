import { beforeEach, describe, expect, test, vi } from 'vitest'
import type { FileCleanupService } from '@modules/platform/files/cleanup'
import type { TextImagesService } from '@modules/tracker/text-images'
import { createFileCleanupService } from '@tests/support/domain/file-cleanup'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { fakeStorage } from '@tests/support/fakes/fake-storage'
import { addFile } from '@tests/support/seed/files'
import { addWorkspace } from '@tests/support/seed/workspaces'

const NOW = new Date('2026-12-22T03:00:00.000Z')

const DAY = 24 * 60 * 60 * 1000

const findReferencedIds = vi.fn<TextImagesService['findReferencedIds']>()

let service: FileCleanupService
let workspaceId: string

beforeEach(async () => {
  resetFakePrisma()
  fakeStorage.reset()
  findReferencedIds.mockReset()
  findReferencedIds.mockResolvedValue([])
  workspaceId = addWorkspace('team').id
  service = await createFileCleanupService(findReferencedIds)
})

function addPicture(daysAgo: number) {
  return addFile({
    workspaceId,
    purpose: 'text_image',
    status: 'ready',
    mime: 'image/webp',
    key: `workspaces/${workspaceId}/${crypto.randomUUID()}`,
    createdAt: new Date(NOW.getTime() - daysAgo * DAY),
  })
}

function idsLeft() {
  return db.files.map(({ id }) => id)
}

describe('FileCleanupService.removeOrphaned, the pictures of texts', () => {
  test('removes the one older than a week that no text holds', async () => {
    const written = addPicture(8)
    const young = addPicture(6)
    addPicture(8)
    findReferencedIds.mockResolvedValue([written.id])

    await expect(service.removeOrphaned(NOW)).resolves.toBe(1)
    expect(idsLeft()).toEqual([written.id, young.id])
  })

  test('keeps one a text took between the search and the release', async () => {
    const picture = addPicture(8)
    findReferencedIds.mockResolvedValueOnce([]).mockResolvedValue([picture.id])

    await expect(service.removeOrphaned(NOW)).resolves.toBe(0)
    expect(idsLeft()).toEqual([picture.id])
    expect(db.files[0]?.releasedAt).toBeNull()
  })

  test('searches the texts once a batch and once more before releasing', async () => {
    Array.from({ length: 400 }, () => addPicture(8))

    await expect(service.removeOrphaned(NOW)).resolves.toBe(400)
    expect(findReferencedIds).toHaveBeenCalledTimes(4)
  })
})
