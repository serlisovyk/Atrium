import { Logger } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { AppModule } from '@app/module'
import { createAdminResetUrl } from '@modules/identity/admin'

async function run(): Promise<void> {
  Logger.overrideLogger(['error'])

  const context = await NestFactory.createApplicationContext(AppModule)

  try {
    console.log(await createAdminResetUrl(context))
  } finally {
    await context.close()
  }
}

run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error)

  console.error(message)
  process.exitCode = 1
})
