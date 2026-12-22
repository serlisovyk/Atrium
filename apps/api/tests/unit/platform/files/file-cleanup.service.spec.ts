import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, test } from 'vitest'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import { FileCleanupRepository } from '@modules/platform/files/cleanup/file-cleanup.repository'
import { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { fakeStorage } from '@tests/support/fakes/fake-storage'
import { addFile } from '@tests/support/seed/files'

const NOW = new Date('2026-12-22T03:00:00.000Z')

const HOUR = 60 * 60 * 1000

const ago = (hours: number) => new Date(NOW.getTime() - hours * HOUR)

let service: FileCleanupService

beforeEach(async () => {
  resetFakePrisma()
  fakeStorage.reset()

  const moduleRef = await Test.createTestingModule({
    providers: [
      FileCleanupService,
      FileCleanupRepository,
      { provide: PrismaService, useValue: fakePrisma },
      { provide: StorageService, useValue: fakeStorage },
    ],
  }).compile()

  service = moduleRef.get(FileCleanupService)
})

async function putBoth(temporaryKey: string, permanentKey: string) {
  const body = new Uint8Array([1])

  await fakeStorage.putObject(temporaryKey, body, 'text/plain')
  await fakeStorage.putObject(permanentKey, body, 'text/plain')
}

describe('FileCleanupService.removeAbandoned', () => {
  test('removes an upload older than a day with both of its objects', async () => {
    const row = addFile({ key: 'tmp/old', createdAt: ago(25), workspaceId: 'w' })

    await putBoth(row.key, 'workspaces/w/old')

    await expect(service.removeAbandoned(NOW)).resolves.toBe(1)
    expect(db.files).toEqual([])
    expect(fakeStorage.keys()).toEqual([])
  })

  test('removes the objects of an account file by the user', async () => {
    addFile({ key: 'tmp/old', createdAt: ago(25), uploadedById: 'u' })

    await putBoth('tmp/old', 'users/u/old')

    await service.removeAbandoned(NOW)

    expect(fakeStorage.keys()).toEqual([])
  })

  test('keeps a young upload, a ready file and one being confirmed', async () => {
    addFile({ key: 'tmp/young', createdAt: ago(23) })
    addFile({ key: 'users/u/ready', createdAt: ago(48), status: 'ready' })
    addFile({
      key: 'tmp/claimed',
      createdAt: ago(24.01),
      claimedAt: new Date(NOW.getTime() - 1000),
    })

    await expect(service.removeAbandoned(NOW)).resolves.toBe(0)
    expect(db.files).toHaveLength(3)
  })

  test('removes more than one batch', async () => {
    Array.from({ length: 250 }, (_, index) =>
      addFile({ key: `tmp/${index}`, createdAt: ago(30) }),
    )

    await expect(service.removeAbandoned(NOW)).resolves.toBe(250)
    expect(db.files).toEqual([])
  })
})
