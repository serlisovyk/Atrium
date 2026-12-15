import { Logger, type INestApplicationContext } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { formatMaintenanceReport, MaintenanceService } from '@modules/maintenance'
import { MaintenanceRunModule } from './maintenance-run.module'

async function run(): Promise<void> {
  Logger.overrideLogger(false)

  let context: INestApplicationContext | undefined

  try {
    context = await NestFactory.createApplicationContext(MaintenanceRunModule)

    const report = await context.get(MaintenanceService).runAll()

    console.log(formatMaintenanceReport(report))
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error)

    console.error(message)
    process.exitCode = 1
  } finally {
    await context?.close()
  }
}

void run()
