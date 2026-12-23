import { randomUUID } from 'node:crypto'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getQueueToken } from '@nestjs/bullmq'
import { Logger, type INestApplicationContext } from '@nestjs/common'
import { Queue } from 'bullmq'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { BACKUP_JOB, BACKUP_QUEUE, jobResultSchema } from '@atrium/shared'
import { DatabaseBackupScheduleService } from '@modules/database-backup/database-backup-schedule.service'
import { CommandService } from '@modules/postgres/command.service'
import { toQueueConnection } from '@common/queue'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import {
  listDump,
  restoreDump,
  runSql,
  withDatabaseName,
} from '@tests/support/database'

const WORKER_TIMEOUT_MS = 30_000

const suffix = randomUUID().slice(0, 8)

const serverUrl = process.env.DATABASE_URL ?? ''

const redisUrl = process.env.REDIS_URL ?? ''

const sourceName = `atrium_backup_source_${suffix}`

const restoredName = `atrium_backup_restored_${suffix}`

const sourceUrl = withDatabaseName(serverUrl, sourceName)

const prefix = `atrium-test-${randomUUID()}`

const config = { database: { url: sourceUrl }, queue: { prefix } }

const queue = new Queue(BACKUP_QUEUE, {
  connection: toQueueConnection(redisUrl),
  prefix,
})

let root: string

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'atrium-backup-'))
  await runSql(serverUrl, `CREATE DATABASE ${sourceName}`)
  await runSql(serverUrl, `CREATE DATABASE ${restoredName}`)
  await runSql(
    sourceUrl,
    "CREATE TABLE note (body text); INSERT INTO note VALUES ('kept')",
  )
})

afterAll(async () => {
  await runSql(serverUrl, `DROP DATABASE ${sourceName} WITH (FORCE)`)
  await runSql(serverUrl, `DROP DATABASE ${restoredName} WITH (FORCE)`)
  await queue.obliterate({ force: true })
  await queue.close()
  await rm(root, { recursive: true, force: true })
})

describe('the backup app on PostgreSQL and Redis', () => {
  const directory = () => join(root, 'dumps')

  let app: INestApplicationContext

  beforeAll(async () => {
    app = await createIntegrationApp({
      ...config,
      backup: { directory: directory() },
    })
  })

  afterAll(() => app.close())

  test('keeps one scheduler however often it registers', async () => {
    const schedule = app.get(DatabaseBackupScheduleService)

    await schedule.register()
    await schedule.register()

    const schedulers = await queue.getJobSchedulers()

    expect(schedulers).toEqual([
      expect.objectContaining({
        name: BACKUP_JOB.DB_BACKUP,
        pattern: '0 2 * * *',
      }),
    ])
    await expect(queue.getGlobalConcurrency()).resolves.toBe(1)
  })

  test(
    'dumps the database into a file that restores into an empty one',
    async () => {
      const added = await queue.add(BACKUP_JOB.DB_BACKUP, {})

      const job = await vi.waitFor(
        async () => {
          const completed = await queue.getCompleted()
          const done = completed.find(({ id }) => id === added.id)

          if (!done) throw new Error('not completed yet')

          return done
        },
        { timeout: WORKER_TIMEOUT_MS },
      )

      const files = await readdir(directory())

      expect(files).toEqual([expect.stringMatching(/^atrium-.*Z\.dump$/)])

      const [name = ''] = files
      const file = join(directory(), name)
      const result = jobResultSchema.parse(job.returnvalue)

      expect(result.summary).toContain(name)
      expect(result.counts.bytes).toBeGreaterThan(0)
      await expect(listDump(file)).resolves.toContain('TABLE DATA public note')

      await restoreDump(file, serverUrl, restoredName)

      const restored = await runSql(
        withDatabaseName(serverUrl, restoredName),
        'SELECT body FROM note',
      )

      expect(restored.trim()).toBe('kept')
    },
    WORKER_TIMEOUT_MS * 2,
  )
})

describe('a shutdown during a dump', () => {
  test(
    'stops pg_dump, leaves no file and keeps the job for a retry',
    async () => {
      const directory = join(root, 'stopped')
      const commandService = new CommandService()
      const started = vi.fn()

      const run: CommandService['run'] = (command, args, env, signal) => {
        const file = args.find((argument) => argument.startsWith('--file='))

        if (!file) return commandService.run(command, args, env, signal)

        return new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => reject(new Error('stopped')))
          void writeFile(file.slice('--file='.length), 'half').then(started)
        })
      }

      const app = await createIntegrationApp(
        { ...config, backup: { directory } },
        (builder) => builder.overrideProvider(CommandService).useValue({ run }),
      )
      app.useLogger(false)

      const added = await app
        .get<Queue>(getQueueToken(BACKUP_QUEUE))
        .add(BACKUP_JOB.DB_BACKUP, {}, { attempts: 2, backoff: 60_000 })

      await vi.waitFor(() => expect(started).toHaveBeenCalled(), {
        timeout: WORKER_TIMEOUT_MS,
      })
      await app.close()

      await expect(readdir(directory)).resolves.toEqual([])
      await expect(queue.getJobState(added.id ?? '')).resolves.toBe('delayed')
    },
    WORKER_TIMEOUT_MS * 2,
  )
})

describe('a server that cannot be reached', () => {
  test('stops the start without showing the password', async () => {
    Logger.overrideLogger(false)

    const url = 'postgresql://atrium:hidden-pa55@127.0.0.1:1/atrium'

    await expect(
      createIntegrationApp({ ...config, database: { url } }),
    ).rejects.toSatisfy(
      (error: Error) =>
        error.message.startsWith('psql exited with code') &&
        !error.message.includes('hidden-pa55'),
    )
  })
})
