import { Logger, type INestApplicationContext } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { AppModule } from '@app/module'
import { DEMO_RESET_FLAG, formatDemoReport, runDemoSeed } from '@scripts/demo'

async function run(): Promise<void> {
  Logger.overrideLogger(false)

  let context: INestApplicationContext | undefined

  try {
    context = await NestFactory.createApplicationContext(AppModule)

    const isReset = process.argv.includes(DEMO_RESET_FLAG)

    const result = await runDemoSeed(context, { isReset })

    console.log(formatDemoReport(result))
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)

    console.error(message)
    process.exitCode = 1
  } finally {
    await context?.close()
  }
}

void run()
