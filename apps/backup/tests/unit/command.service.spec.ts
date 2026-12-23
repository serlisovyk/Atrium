import { describe, expect, test } from 'vitest'
import { CommandService } from '@modules/postgres/command.service'

const service = new CommandService()

const runNode = (
  script: string,
  env: Record<string, string> = {},
  signal?: AbortSignal,
) => service.run(process.execPath, ['-e', script], env, signal)

const WAIT_FOREVER = 'setInterval(() => {}, 1000)'

describe('CommandService', () => {
  test('answers the standard output of the program', async () => {
    await expect(runNode('process.stdout.write("done")')).resolves.toBe('done')
  })

  test('gives the program the variables on top of its own', async () => {
    await expect(
      runNode('process.stdout.write(process.env.PGPASSWORD)', {
        PGPASSWORD: 'secret',
      }),
    ).resolves.toBe('secret')
  })

  test('fails with the error output of a non-zero exit', async () => {
    await expect(
      runNode('process.stderr.write("disk full\\n"); process.exit(3)'),
    ).rejects.toThrow(/exited with code 3: disk full$/)
  })

  test('keeps the end of a long error output', async () => {
    await expect(
      runNode(
        'process.stderr.write("a".repeat(10000) + "the end"); process.exitCode = 1',
      ),
    ).rejects.toSatisfy(
      (error: Error) =>
        error.message.endsWith('the end') && error.message.length < 4200,
    )
  })

  test('says that a missing program could not be started', async () => {
    await expect(service.run('atrium-no-such-program', [], {})).rejects.toThrow(
      'atrium-no-such-program could not be started',
    )
  })

  test('stops the program when the signal aborts', async () => {
    const controller = new AbortController()

    const running = runNode(WAIT_FOREVER, {}, controller.signal)

    controller.abort()

    await expect(running).rejects.toThrow('was stopped')
  })

  test('starts nothing when the signal is already aborted', async () => {
    await expect(runNode(WAIT_FOREVER, {}, AbortSignal.abort())).rejects.toThrow(
      'was stopped',
    )
  })
})
