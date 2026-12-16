import { SavedService } from '@modules/saved'
import { findDemoProjectId, findDemoTaskId } from './saved.utils'
import { SAVED_PROJECTS, SAVED_TASKS } from './saved.constants'
import type { DemoContext, DemoScenario } from './demo.types'

async function runSaved(demo: DemoContext): Promise<void> {
  const savedService = demo.get(SavedService)

  for (const saved of SAVED_PROJECTS) {
    const projectId = await findDemoProjectId(demo, saved)

    await savedService.saveProject(demo.registry.person(saved.person).id, projectId)
  }

  for (const saved of SAVED_TASKS) {
    const taskId = await findDemoTaskId(demo, saved)

    await savedService.saveTask(demo.registry.person(saved.person).id, taskId)
  }
}

export const savedScenario: DemoScenario = { name: 'saved', run: runSaved }
