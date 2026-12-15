import { addDemoTask, moveDemoTask, toDemoDueDate } from './demo-projects.utils'
import { CLOSED_STATUSES, OWNER, STATUS } from './tracker.constants'
import type { DemoBulkTask, DemoProject } from './demo.types'

function isClosedLater(row: DemoBulkTask): boolean {
  return CLOSED_STATUSES.includes(row.status)
}

export async function addDemoBulk(
  project: DemoProject,
  who: string,
  rows: readonly DemoBulkTask[],
): Promise<void> {
  for (const row of rows) {
    const { title, dueDay, estimate, status, ...fields } = row

    await addDemoTask(project, who, title, {
      ...fields,
      status: isClosedLater(row) ? STATUS.TODO : status,
      dueDate: toDemoDueDate(project, dueDay),
      estimateMinutes: estimate,
    })
  }
}

export async function closeDemoBulk(
  project: DemoProject,
  rows: readonly DemoBulkTask[],
): Promise<void> {
  for (const row of rows.filter(isClosedLater)) {
    await moveDemoTask(project, row.assignee ?? OWNER, row.title, row.status)
  }
}
