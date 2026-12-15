import { archiveDemoProject, deleteDemoProject } from './demo-project-settings.utils'
import { addDemoTask, createDemoProject, moveDemoTask } from './demo-projects.utils'
import {
  ARCHIVED_KEY,
  ARCHIVED_NOTE,
  ARCHIVED_PROJECT,
  ARCHIVED_TASKS,
  DELETED_KEY,
  DELETED_NOTE,
  DELETED_PROJECT,
  DELETED_TASK,
} from './retired-projects.constants'
import { DEVELOPER, OWNER, STATUS } from './tracker.constants'
import type { DemoContext, DemoScenario } from './demo.types'

async function archiveOldProject(demo: DemoContext): Promise<void> {
  const { clock } = demo

  await clock.at(-45, 10)

  const promo = await createDemoProject(demo, ARCHIVED_PROJECT)

  await addDemoTask(promo, OWNER, ARCHIVED_TASKS.LANDING, { assignee: DEVELOPER })
  await addDemoTask(promo, OWNER, ARCHIVED_TASKS.MAILING, { assignee: OWNER })

  await clock.at(-40, 16)
  await moveDemoTask(promo, DEVELOPER, ARCHIVED_TASKS.LANDING, STATUS.DONE)
  await moveDemoTask(promo, OWNER, ARCHIVED_TASKS.MAILING, STATUS.DONE)

  await clock.at(-38, 12)
  await archiveDemoProject(promo, OWNER)

  demo.registry.addProject({
    key: ARCHIVED_KEY,
    name: ARCHIVED_PROJECT.name,
    workspace: demo.registry.workspace(ARCHIVED_PROJECT.workspaceKey).name,
    note: ARCHIVED_NOTE,
  })
}

async function deleteTestProject(demo: DemoContext): Promise<void> {
  const { clock } = demo

  await clock.at(-20, 10)

  const old = await createDemoProject(demo, DELETED_PROJECT)

  await addDemoTask(old, OWNER, DELETED_TASK)

  await clock.at(-19, 11)
  await deleteDemoProject(old, OWNER)

  demo.registry.addProject({
    key: DELETED_KEY,
    name: DELETED_PROJECT.name,
    workspace: demo.registry.workspace(DELETED_PROJECT.workspaceKey).name,
    note: DELETED_NOTE,
  })
}

async function runRetired(demo: DemoContext): Promise<void> {
  await archiveOldProject(demo)

  await deleteTestProject(demo)
}

export const retiredProjectsScenario: DemoScenario = {
  name: 'retired-projects',
  run: runRetired,
}
