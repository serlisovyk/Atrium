import { APP_KEY, APP_TASK } from './app-project.constants'
import { DEVELOPER, OWNER } from './tracker.constants'
import { WEB_KEY, WEB_TASK } from './web-project.constants'
import type { DemoSavedProject, DemoSavedTask } from './saved.types'

export const SAVED_PROJECTS: readonly DemoSavedProject[] = [
  { person: OWNER, project: WEB_KEY },
  { person: OWNER, project: APP_KEY },
  { person: DEVELOPER, project: WEB_KEY },
]

export const SAVED_TASKS: readonly DemoSavedTask[] = [
  { person: OWNER, project: WEB_KEY, title: WEB_TASK.HOME_MOCKUP },
  { person: OWNER, project: APP_KEY, title: APP_TASK.LOGIN },
  { person: DEVELOPER, project: WEB_KEY, title: WEB_TASK.BOOKING },
  { person: DEVELOPER, project: WEB_KEY, title: WEB_TASK.MENU_API },
]

export const SAVED_WORKSPACE_KEY = 'zerno'
