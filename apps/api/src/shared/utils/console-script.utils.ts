import {
  Logger,
  type INestApplicationContext,
  type LogLevel,
  type Type,
} from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { toErrorReason } from './error.utils'

export async function runConsoleScript(
  module: Type,
  logLevels: LogLevel[] | false,
  action: (context: INestApplicationContext) => Promise<string>,
): Promise<void> {
  Logger.overrideLogger(logLevels)

  let context: INestApplicationContext | undefined

  try {
    context = await NestFactory.createApplicationContext(module)

    console.log(await action(context))
  } catch (error: unknown) {
    console.error(toErrorReason(error))
    process.exitCode = 1
  } finally {
    await context?.close()
  }
}
