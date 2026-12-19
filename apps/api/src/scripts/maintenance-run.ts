import type { INestApplicationContext } from '@nestjs/common'
import {
  formatMaintenanceReport,
  MaintenanceService,
} from '@modules/platform/maintenance'
import { runConsoleScript } from '@shared/utils'
import { MaintenanceRunModule } from './maintenance-run.module'

async function runMaintenance(context: INestApplicationContext): Promise<string> {
  const report = await context.get(MaintenanceService).runAll()

  return formatMaintenanceReport(report)
}

void runConsoleScript(MaintenanceRunModule, false, runMaintenance)
