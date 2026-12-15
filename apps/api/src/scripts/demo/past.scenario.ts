import type { DemoContext, DemoScenario } from './demo.types'

async function runPast(demo: DemoContext): Promise<void> {
  const { clock, datesRepository, registry } = demo

  const windows = await clock.finish()

  const workspaceIds = registry.listWorkspaces().map(({ id }) => id)

  await datesRepository.shiftWindowsToPast(workspaceIds, windows)
}

export const pastScenario: DemoScenario = { name: 'past', run: runPast }
