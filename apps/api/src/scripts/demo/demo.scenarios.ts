import type { DemoScenario } from './demo.types'
import { identityScenario } from './identity.scenario'
import { workspacesScenario } from './workspaces.scenario'

export const DEMO_SCENARIOS: readonly DemoScenario[] = [
  identityScenario,
  workspacesScenario,
]
