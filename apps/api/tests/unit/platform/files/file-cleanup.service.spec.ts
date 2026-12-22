import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import { FileCleanupRepository } from '@modules/platform/files/cleanup/file-cleanup.repository'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { WorkspaceAccessRepository } from '@modules/workspaces/access/workspace-access.repository'
import { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { db, fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { fakeStorage } from '@tests/support/fakes/fake-storage'
import { addAvatarFile, addFile } from '@tests/support/seed/files'
import { addProject } from '@tests/support/seed/projects'
import { addTaskAttachment } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { addWorkspace } from '@tests/support/seed/workspaces'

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
      WorkspaceAccessService,
      WorkspaceAccessRepository,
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

describe('FileCleanupService and the preview of a picture', () => {
  const body = new Uint8Array([1])

  async function addPreviewed(fields = {}) {
    const key = `workspaces/w/${crypto.randomUUID()}`
    const previewKey = `${key}-preview`
    const row = addFile({
      workspaceId: 'w',
      status: 'ready',
      mime: 'image/webp',
      key,
      previewKey,
      ...fields,
    })

    await fakeStorage.putObject(key, body, 'image/webp')
    await fakeStorage.putObject(previewKey, body, 'image/webp')

    return row
  }

  test('removes it with a released file', async () => {
    const { id } = await addPreviewed({ releasedAt: NOW })

    await expect(service.removeReleased(id)).resolves.toBe(1)
    expect(fakeStorage.keys()).toEqual([])
  })

  test('removes it with the files of a workspace', async () => {
    await addPreviewed()

    await expect(service.removeOfWorkspace('w', NOW)).resolves.toBe(1)
    expect(fakeStorage.keys()).toEqual([])
  })

  test('removes it with the files nothing uses', async () => {
    await addPreviewed({ releasedAt: NOW })

    await service.removeOrphaned(NOW)

    expect(fakeStorage.keys()).toEqual([])
  })

  test('removes the one an interrupted confirmation left', async () => {
    addFile({
      workspaceId: 'w',
      key: 'tmp/left',
      mime: 'image/png',
      createdAt: ago(25),
    })
    await putBoth('tmp/left', 'workspaces/w/left')
    await fakeStorage.putObject('workspaces/w/left-preview', body, 'image/webp')

    await service.removeAbandoned(NOW)

    expect(fakeStorage.keys()).toEqual([])
  })
})

async function addStored(workspaceId: string | null, fields = {}) {
  const row = addFile({
    workspaceId,
    status: 'ready',
    key: `workspaces/${workspaceId}/${crypto.randomUUID()}`,
    ...fields,
  })

  await fakeStorage.putObject(row.key, new Uint8Array([1]), 'text/plain')

  return row
}

describe('FileCleanupService.removeOfWorkspace', () => {
  test('removes the ready and pending files of that workspace only', async () => {
    await addStored('w')
    addFile({ workspaceId: 'w', key: 'tmp/pending' })
    await putBoth('tmp/pending', 'workspaces/w/pending')
    const other = await addStored('other')
    const account = await addStored(null, { key: 'users/u/a' })

    await expect(service.removeOfWorkspace('w', NOW)).resolves.toBe(2)

    expect(db.files).toEqual([other, account])
    expect(fakeStorage.keys()).toEqual([other.key, account.key])
  })

  test('keeps a file that is being confirmed for the sweep', async () => {
    const claimed = await addStored('w', {
      status: 'pending',
      key: 'tmp/claimed',
      claimedAt: new Date(NOW.getTime() - 1000),
    })

    await expect(service.removeOfWorkspace('w', NOW)).resolves.toBe(0)
    expect(db.files).toEqual([claimed])
    expect(fakeStorage.keys()).toEqual(['tmp/claimed'])
  })

  test('removes more than one batch', async () => {
    await Promise.all(Array.from({ length: 1200 }, () => addStored('w')))

    await expect(service.removeOfWorkspace('w', NOW)).resolves.toBe(1200)
    expect(db.files).toEqual([])
    expect(fakeStorage.keys()).toEqual([])
  })

  test('keeps the row of an object the storage did not remove, and fails', async () => {
    const stuck = await addStored('w')
    await addStored('w')
    fakeStorage.failRemovalOf(stuck.key)

    await expect(service.removeOfWorkspace('w', NOW)).rejects.toThrow(
      'Objects of files were not removed: 1',
    )
    expect(db.files).toEqual([stuck])
    expect(fakeStorage.keys()).toEqual([stuck.key])
  })
})

describe('FileCleanupService.removeReleased', () => {
  const released = () =>
    addFile({ key: 'users/u/old', status: 'ready', releasedAt: NOW })

  test('removes the object of a released file, then its row', async () => {
    const { id, key } = released()

    await fakeStorage.putObject(key, new Uint8Array([1]), 'image/webp')

    await expect(service.removeReleased(id)).resolves.toBe(1)
    expect(db.files).toEqual([])
    expect(fakeStorage.keys()).toEqual([])
  })

  test('keeps a file that was not released', async () => {
    const { id } = addFile({ status: 'ready' })

    await expect(service.removeReleased(id)).resolves.toBe(0)
    expect(db.files).toHaveLength(1)
  })

  test('keeps the row when the object stays', async () => {
    const { id } = released()
    const down = new Error('down')

    vi.spyOn(fakeStorage, 'removeObject').mockRejectedValueOnce(down)

    await expect(service.removeReleased(id)).rejects.toThrow(down)
    expect(db.files).toHaveLength(1)
  })
})

describe('FileCleanupService.removeDetached', () => {
  test('removes the files whose attachment is gone, and no other', async () => {
    const kept = await addStored('w', { attachedAt: ago(1) })
    const uploaded = await addStored('w')
    const gone = await addStored('w', { attachedAt: ago(1) })

    addTaskAttachment('t', 'u', { fileId: kept.id })

    await expect(service.removeDetached()).resolves.toBe(1)
    expect(db.files).toEqual([kept, uploaded])
    expect(fakeStorage.keys()).not.toContain(gone.key)
    expect(fakeStorage.keys()).toHaveLength(2)
  })

  test('fails and keeps the row when an object stays', async () => {
    const stuck = await addStored('w', { attachedAt: ago(1) })
    fakeStorage.failRemovalOf(stuck.key)

    await expect(service.removeDetached()).rejects.toThrow(
      'Objects of files were not removed: 1',
    )
    expect(db.files).toEqual([stuck])
  })
})

describe('FileCleanupService.removeOrphaned', () => {
  test('removes the files of the workspaces that no longer exist', async () => {
    const { id } = addWorkspace('team')
    const kept = await addStored(id)
    const account = await addStored(null, { key: 'users/u/a' })
    await addStored('gone')
    await addStored('gone-too')

    await expect(service.removeOrphaned(NOW)).resolves.toBe(2)
    expect(db.files).toEqual([kept, account])
    expect(fakeStorage.keys()).toEqual([kept.key, account.key])
  })

  test('cleans the other workspaces when an object of one is stuck', async () => {
    const stuck = await addStored('gone')
    await addStored('gone-too')
    fakeStorage.failRemovalOf(stuck.key)

    await expect(service.removeOrphaned(NOW)).rejects.toThrow(
      'Objects of files were not removed: 1',
    )
    expect(db.files).toEqual([stuck])
  })
})

describe('FileCleanupService.removeOrphaned, the files nothing uses', () => {
  async function addStored(fields: Parameters<typeof addAvatarFile>[1]) {
    const file = addAvatarFile('u', { createdAt: ago(49), ...fields })

    await fakeStorage.putObject(file.key, new Uint8Array([1]), 'image/webp')

    return file
  }

  const ids = () => db.files.map(({ id }) => id)

  test('removes a confirmed avatar that no user points at', async () => {
    await addStored({})

    await expect(service.removeOrphaned(NOW)).resolves.toBe(1)
    expect(db.files).toEqual([])
    expect(fakeStorage.keys()).toEqual([])
  })

  test.each(['workspace_icon', 'project_icon'] as const)(
    'removes a confirmed %s that nothing points at',
    async (purpose) => {
      await addStored({ purpose })

      await expect(service.removeOrphaned(NOW)).resolves.toBe(1)
      expect(db.files).toEqual([])
      expect(fakeStorage.keys()).toEqual([])
    },
  )

  test('keeps an avatar in use, a young one and a file of another purpose', async () => {
    const used = await addStored({})
    const young = await addStored({ createdAt: ago(47) })
    const attachment = await addStored({
      purpose: 'attachment',
      attachedAt: ago(49),
    })

    addTaskAttachment('t', 'u', { fileId: attachment.id })

    addUser('Ada', { avatarFileId: used.id })

    await expect(service.removeOrphaned(NOW)).resolves.toBe(0)
    expect(ids()).toEqual([used.id, young.id, attachment.id])
    expect(fakeStorage.keys()).toHaveLength(3)
  })

  test('keeps the icon of a workspace and of a project', async () => {
    const workspaceIcon = await addStored({ purpose: 'workspace_icon' })
    const projectIcon = await addStored({ purpose: 'project_icon' })
    const workspace = addWorkspace('team')
    const row = db.workspaces.find(({ id }) => id === workspace.id)

    if (row) row.iconFileId = workspaceIcon.id

    addProject(workspace.id, 'WEB', { iconFileId: projectIcon.id })

    await expect(service.removeOrphaned(NOW)).resolves.toBe(0)
    expect(ids()).toEqual([workspaceIcon.id, projectIcon.id])
    expect(fakeStorage.keys()).toHaveLength(2)
  })

  test('removes an attachment that was never attached, after two days', async () => {
    const young = await addStored({ purpose: 'attachment', createdAt: ago(47) })
    await addStored({ purpose: 'attachment' })

    await expect(service.removeOrphaned(NOW)).resolves.toBe(1)
    expect(ids()).toEqual([young.id])
  })

  test('removes the file of a deleted attachment whatever its age', async () => {
    await addStored({
      purpose: 'attachment',
      createdAt: ago(1),
      attachedAt: ago(1),
    })

    await expect(service.removeOrphaned(NOW)).resolves.toBe(1)
    expect(db.files).toEqual([])
    expect(fakeStorage.keys()).toEqual([])
  })

  test('removes a released file whatever its age', async () => {
    await addStored({ createdAt: ago(1), releasedAt: ago(1) })

    await expect(service.removeOrphaned(NOW)).resolves.toBe(1)
    expect(db.files).toEqual([])
  })

  test('keeps the row of a released file the storage did not remove, and fails', async () => {
    const stuck = await addStored({ releasedAt: ago(1) })

    await addStored({ releasedAt: ago(1) })
    fakeStorage.failRemovalOf(stuck.key)

    await expect(service.removeOrphaned(NOW)).rejects.toThrow(
      'Objects of files were not removed: 1',
    )
    expect(ids()).toEqual([stuck.id])
  })
})
