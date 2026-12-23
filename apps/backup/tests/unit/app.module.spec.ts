import { getQueueToken } from '@nestjs/bullmq'
import { Logger, type INestApplicationContext } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { BACKUP_JOB, BACKUP_QUEUE } from '@atrium/shared'
import { AppModule } from '@app/module'
import { DatabaseBackupProcessor } from '@modules/database-backup/database-backup.processor'
import { CommandService } from '@modules/postgres/command.service'

const run: CommandService['run'] = (command) =>
  Promise.resolve(command === 'pg_dump' ? 'pg_dump (PostgreSQL) 16.1\n' : '160001\n')

const queue = {
  on: vi.fn(),
  setGlobalConcurrency: vi.fn(() => Promise.resolve()),
  upsertJobScheduler: vi.fn(() => Promise.resolve()),
  close: vi.fn(() => Promise.resolve()),
}

let app: INestApplicationContext

async function startApp(): Promise<void> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(CommandService)
    .useValue({ run })
    .overrideProvider(getQueueToken(BACKUP_QUEUE))
    .useValue(queue)
    .overrideProvider(DatabaseBackupProcessor)
    .useValue({})
    .compile()

  app = await moduleRef.init()
}

afterEach(async () => {
  await app.close()
  vi.restoreAllMocks()
})

describe('the backup app', () => {
  test('schedules the dump every night at 02:00 UTC, one at a time', async () => {
    await startApp()

    await vi.waitFor(() =>
      expect(queue.upsertJobScheduler).toHaveBeenCalledWith(
        BACKUP_JOB.DB_BACKUP,
        { pattern: '0 2 * * *', tz: 'UTC' },
        { name: BACKUP_JOB.DB_BACKUP },
      ),
    )
    expect(queue.setGlobalConcurrency).toHaveBeenCalledWith(1)
  })

  test('starts when Redis refuses the schedule, and logs why', async () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined)
    const failure = new Error('connection refused')
    queue.setGlobalConcurrency.mockRejectedValueOnce(failure)

    await startApp()

    await vi.waitFor(() => expect(error).toHaveBeenCalledWith(failure))
  })
})
