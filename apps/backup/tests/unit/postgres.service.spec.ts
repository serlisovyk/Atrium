import { ConfigService } from '@nestjs/config'
import { Test } from '@nestjs/testing'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { PostgresModule, PostgresService } from '@modules/postgres'
import { CommandService } from '@modules/postgres/command.service'
import { ConfigModule } from '@common/config'

const URL = 'postgresql://atrium:pa55word@db:5432/atrium'

const run = vi.fn<CommandService['run']>()

function answerVersions(client: number, server: number): void {
  run.mockImplementation((command) =>
    Promise.resolve(
      command === 'pg_dump'
        ? `pg_dump (PostgreSQL) ${client}.1\n`
        : `${server}0004\n`,
    ),
  )
}

async function createService(): Promise<PostgresService> {
  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule, PostgresModule],
  })
    .overrideProvider(CommandService)
    .useValue({ run })
    .overrideProvider(ConfigService)
    .useValue({ get: () => URL })
    .compile()

  return moduleRef.get(PostgresService)
}

beforeEach(() => {
  run.mockReset()
  answerVersions(16, 16)
})

describe('the version check on start', () => {
  test('asks pg_dump and the server, the password only in the environment', async () => {
    await createService()

    expect(run.mock.calls.map(([command]) => command)).toEqual(['pg_dump', 'psql'])

    for (const [, args, env] of run.mock.calls) {
      expect(args.join(' ')).not.toContain('pa55word')
      expect(env.PGPASSWORD).toBe('pa55word')
    }
  })

  test('accepts a pg_dump newer than the server', async () => {
    answerVersions(17, 16)

    await expect(createService()).resolves.toBeInstanceOf(PostgresService)
  })

  test('stops the start when pg_dump is older than the server', async () => {
    answerVersions(16, 17)

    await expect(createService()).rejects.toThrow(
      'pg_dump 16 is older than the PostgreSQL server 17',
    )
  })

  test('stops the start when the server cannot be asked, without secrets', async () => {
    run.mockImplementation((command) =>
      command === 'pg_dump'
        ? Promise.resolve('pg_dump (PostgreSQL) 16.1\n')
        : Promise.reject(new Error('psql exited with code 2: pa55word')),
    )

    await expect(createService()).rejects.toThrow(
      'psql exited with code 2: [redacted]',
    )
  })
})

describe('dump', () => {
  test('writes a custom dump to the file', async () => {
    const service = await createService()
    const { signal } = new AbortController()

    await service.dump('/backups/a.dump.part', signal)

    expect(run).toHaveBeenLastCalledWith(
      'pg_dump',
      ['--no-password', '--format=custom', '--file=/backups/a.dump.part'],
      expect.objectContaining({ PGPASSWORD: 'pa55word' }),
      signal,
    )
  })

  test('cleans the error of a failed dump', async () => {
    const service = await createService()
    run.mockRejectedValue(
      new Error(`pg_dump exited with code 1: could not connect to ${URL}`),
    )

    await expect(service.dump('a', new AbortController().signal)).rejects.toSatisfy(
      (error: Error) => !error.message.includes('pa55word'),
    )
  })
})
