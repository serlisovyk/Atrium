import { Logger, type INestApplicationContext } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { AppModule } from '@app/module'
import { createAdminResetUrl } from '@modules/identity/admin'

async function run(): Promise<void> {
  Logger.overrideLogger(['error'])

  let context: INestApplicationContext | undefined

  try {
    context = await NestFactory.createApplicationContext(AppModule)

    console.log(await createAdminResetUrl(context))
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)

    console.error(message)
    process.exitCode = 1
  } finally {
    await context?.close()
  }
}

void run()
