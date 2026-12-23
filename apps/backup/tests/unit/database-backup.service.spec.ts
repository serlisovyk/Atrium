import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
  type MockInstance,
} from 'vitest'
import { DatabaseBackupService } from '@modules/database-backup/database-backup.service'
import { PostgresService } from '@modules/postgres'

const DUMP = 'atrium-2026-12-23T02-00-00Z.dump'

const dump = vi.fn<PostgresService['dump']>()

let root: string

let directory: string

let log: MockInstance<Logger['log']>

async function createService(): Promise<DatabaseBackupService> {
  const moduleRef = await Test.createTestingModule({
    providers: [
      DatabaseBackupService,
      { provide: PostgresService, useValue: { dump } },
      { provide: ConfigService, useValue: { get: () => directory } },
    ],
  }).compile()

  return moduleRef.get(DatabaseBackupService)
}

function writeAndWaitForStop(file: string, signal: AbortSignal): Promise<void> {
  return new Promise((_resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('was stopped')))
    void writeFile(file, 'half')
  })
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'atrium-backup-'))
  directory = join(root, 'dumps')
  dump.mockReset().mockImplementation((file) => writeFile(file, 'PGDMP'))
  log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined)
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-23T02:00:00.512Z'))
})

afterEach(async () => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  await rm(root, { recursive: true, force: true })
})

describe('DatabaseBackupService', () => {
  test('dumps to a partial file and renames it at the end', async () => {
    const service = await createService()

    const report = await service.dumpDatabase()

    expect(report).toEqual({ file: DUMP, bytes: 5, durationMs: 0 })
    expect(dump).toHaveBeenCalledWith(
      join(directory, `${DUMP}.part`),
      expect.any(AbortSignal),
    )
    await expect(readdir(directory)).resolves.toEqual([DUMP])
    expect(log).toHaveBeenCalledWith(`Database dumped to ${DUMP}: 5 bytes in 0 ms`)
  })

  test('leaves no partial file after a failed dump', async () => {
    const service = await createService()
    dump.mockImplementation(async (file) => {
      await writeFile(file, 'half')

      throw new Error('disk full')
    })

    await expect(service.dumpDatabase()).rejects.toThrow('disk full')
    await expect(readdir(directory)).resolves.toEqual([])
  })

  test('removes the partial file a killed process left, and nothing else', async () => {
    const service = await createService()
    await service.dumpDatabase()
    await writeFile(join(directory, 'atrium-2026-01-01T02-00-00Z.dump.part'), '')
    await writeFile(join(directory, 'notes.part'), '')
    vi.setSystemTime(new Date('2026-12-24T02:00:00Z'))

    await service.dumpDatabase()

    await expect(readdir(directory)).resolves.toEqual([
      DUMP,
      'atrium-2026-12-24T02-00-00Z.dump',
      'notes.part',
    ])
  })

  test('stops a running dump on shutdown and removes its file', async () => {
    const service = await createService()
    dump.mockImplementation(writeAndWaitForStop)

    const running = expect(service.dumpDatabase()).rejects.toThrow('was stopped')

    await vi.waitFor(() => expect(dump).toHaveBeenCalled())
    service.onModuleDestroy()

    await running
    await expect(readdir(directory)).resolves.toEqual([])
  })
})
