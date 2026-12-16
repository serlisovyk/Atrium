import type { DemoScenario } from './demo.types'
import { appProjectScenario } from './app-project.scenario'
import { diplomaProjectScenario } from './diploma-project.scenario'
import { identityScenario } from './identity.scenario'
import { notificationsScenario } from './notifications.scenario'
import { pastScenario } from './past.scenario'
import { retiredProjectsScenario } from './retired-projects.scenario'
import { savedScenario } from './saved.scenario'
import { studyProjectScenario } from './study-project.scenario'
import { webProjectScenario } from './web-project.scenario'
import { workspacesScenario } from './workspaces.scenario'

export const DEMO_SCENARIOS: readonly DemoScenario[] = [
  identityScenario,
  workspacesScenario,
  webProjectScenario,
  appProjectScenario,
  studyProjectScenario,
  retiredProjectsScenario,
  diplomaProjectScenario,
  notificationsScenario,
  savedScenario,
  pastScenario,
]
