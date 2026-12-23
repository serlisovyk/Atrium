import { Logger } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { BACKUP_JOB } from '@atrium/shared'
import { DatabaseBackupProcessor } from '@modules/database-backup/database-backup.processor'
import { DatabaseBackupService } from '@modules/database-backup/database-backup.service'

const dumpDatabase = vi.fn<DatabaseBackupService['dumpDatabase']>()

async function createProcessor(): Promise<DatabaseBackupProcessor> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      DatabaseBackupProcessor,
      { provide: DatabaseBackupService, useValue: { dumpDatabase } },
    ],
  }).compile()

  return moduleRef.get(DatabaseBackupProcessor)
}

beforeEach(() => {
  dumpDatabase.mockReset()
})

describe('DatabaseBackupProcessor', () => {
  test('dumps the database and answers the file, size and duration', async () => {
    dumpDatabase.mockResolvedValue({ file: 'a.dump', bytes: 7, durationMs: 12 })
    const processor = await createProcessor()

    await expect(processor.process({ name: BACKUP_JOB.DB_BACKUP })).resolves.toEqual(
      {
        summary: 'Database dumped to a.dump: 7 bytes in 12 ms',
        counts: { bytes: 7, durationMs: 12 },
      },
    )
  })

  test('refuses an unknown job', async () => {
    const processor = await createProcessor()

    await expect(processor.process({ name: 'other' })).rejects.toThrow(
      'Unknown backup job: other',
    )
    expect(dumpDatabase).not.toHaveBeenCalled()
  })

  test('logs a failed job and a worker error', async () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined)
    const processor = await createProcessor()

    processor.onFailed(undefined, new Error('stalled'))
    processor.onError(new Error('lost'))

    expect(error).toHaveBeenCalledWith('A job failed: stalled')
    expect(warn).toHaveBeenCalledWith('Queue worker error: lost')
  })
})
