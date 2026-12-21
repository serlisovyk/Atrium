import { Logger, Module } from '@nestjs/common'
import { NestApplicationContext, NestFactory } from '@nestjs/core'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { runConsoleScript } from '@shared/utils'
import { createStub } from '@tests/support/fakes/create-stub'

@Module({})
class ScriptModule {}

const OUTPUT = 'https://atrium.test/reset/token'

const close = vi.fn<() => Promise<void>>()

const context = createStub(NestApplicationContext, { close })

const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)

const logError = vi.spyOn(console, 'error').mockImplementation(() => undefined)

const create = vi.spyOn(NestFactory, 'createApplicationContext')

const overrideLogger = vi.spyOn(Logger, 'overrideLogger')

beforeEach(() => {
  create.mockResolvedValue(context)
  close.mockResolvedValue(undefined)
})

afterEach(() => {
  vi.clearAllMocks()
  process.exitCode = undefined
})

describe('runConsoleScript', () => {
  test('prints what the action answers and closes the context', async () => {
    const action = vi.fn().mockResolvedValue(OUTPUT)

    await runConsoleScript(ScriptModule, ['error'], action)

    expect(overrideLogger).toHaveBeenCalledWith(['error'])
    expect(create).toHaveBeenCalledWith(ScriptModule)
    expect(action).toHaveBeenCalledWith(context)
    expect(log).toHaveBeenCalledWith(OUTPUT)
    expect(logError).not.toHaveBeenCalled()
    expect(process.exitCode).toBeUndefined()
    expect(close).toHaveBeenCalledOnce()
  })

  test('prints the reason of a failed action, sets the exit code and closes', async () => {
    await runConsoleScript(ScriptModule, false, () =>
      Promise.reject(new Error('boom')),
    )

    expect(overrideLogger).toHaveBeenCalledWith(false)
    expect(log).not.toHaveBeenCalled()
    expect(logError).toHaveBeenCalledWith('boom')
    expect(process.exitCode).toBe(1)
    expect(close).toHaveBeenCalledOnce()
  })

  test('prints a failed start and has no context to close', async () => {
    create.mockRejectedValue(new Error('no database'))

    await runConsoleScript(ScriptModule, false, () => Promise.resolve(OUTPUT))

    expect(logError).toHaveBeenCalledWith('no database')
    expect(process.exitCode).toBe(1)
    expect(close).not.toHaveBeenCalled()
  })
})
