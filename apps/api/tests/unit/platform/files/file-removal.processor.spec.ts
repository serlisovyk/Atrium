import { Test } from '@nestjs/testing'
import { describe, expect, test, vi } from 'vitest'
import { FileCleanupService } from '@modules/platform/files/cleanup'
import { FileRemovalProcessor } from '@modules/platform/files/removal/file-removal.processor'

const removeOfWorkspace = vi.fn(() => Promise.resolve(3))

const removeReleased = vi.fn(() => Promise.resolve(1))

const removeDetached = vi.fn(() => Promise.resolve(2))

async function createProcessor() {
  const moduleRef = await Test.createTestingModule({
    providers: [
      FileRemovalProcessor,
      {
        provide: FileCleanupService,
        useValue: { removeOfWorkspace, removeReleased, removeDetached },
      },
    ],
  }).compile()

  return moduleRef.get(FileRemovalProcessor)
}

describe('FileRemovalProcessor', () => {
  test('removes the files of the workspace of the job', async () => {
    const processor = await createProcessor()

    const result = await processor.process({
      name: 'remove-workspace-files',
      data: { workspaceId: 'w' },
    })

    expect(removeOfWorkspace).toHaveBeenCalledWith('w', expect.any(Date))
    expect(result).toEqual({
      summary: 'Removed files of a deleted workspace: 3',
      counts: { files: 3 },
    })
  })

  test('removes the released file of the job', async () => {
    const processor = await createProcessor()

    const result = await processor.process({
      name: 'remove-released-file',
      data: { fileId: 'f' },
    })

    expect(removeReleased).toHaveBeenCalledWith('f')
    expect(result).toEqual({
      summary: 'Removed released files: 1',
      counts: { files: 1 },
    })
  })

  test('removes the files whose attachments are gone', async () => {
    const processor = await createProcessor()

    const result = await processor.process({
      name: 'remove-detached-attachments',
      data: {},
    })

    expect(removeDetached).toHaveBeenCalled()
    expect(result).toEqual({
      summary: 'Removed files of deleted attachments: 2',
      counts: { files: 2 },
    })
  })

  test('rejects a job it does not know', async () => {
    const processor = await createProcessor()

    await expect(
      processor.process({ name: 'other', data: { workspaceId: 'w' } }),
    ).rejects.toThrow('Unknown file removal job: other')
  })
})
