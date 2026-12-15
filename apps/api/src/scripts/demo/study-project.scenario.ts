import { removeDemoStatus, restyleDemoStatus } from './demo-project-settings.utils'
import {
  addDemoTask,
  commentDemoTask,
  createDemoProject,
  logDemoTime,
  moveDemoTask,
} from './demo-projects.utils'
import {
  STUDY_KEY,
  STUDY_NOTE,
  STUDY_PROJECT,
  STUDY_STATUS,
  STUDY_TASK,
  SUPERVISOR_COMMENT,
} from './study-project.constants'
import { OWNER, STATUS } from './tracker.constants'
import type { DemoContext, DemoProject, DemoScenario } from './demo.types'

const S = STUDY_STATUS

const T = STUDY_TASK

async function setUp(demo: DemoContext): Promise<DemoProject> {
  await demo.clock.at(-40, 17)

  const ths = await createDemoProject(demo, STUDY_PROJECT)

  await restyleDemoStatus(ths, OWNER, STATUS.BACKLOG, S.IDEAS)
  await restyleDemoStatus(ths, OWNER, STATUS.TODO, S.PLANNED)
  await restyleDemoStatus(ths, OWNER, STATUS.DOING, S.WRITING, 'orange')
  await restyleDemoStatus(ths, OWNER, STATUS.REVIEW, S.SUPERVISOR, 'pink')
  await restyleDemoStatus(ths, OWNER, STATUS.DONE, S.HANDED)
  await removeDemoStatus(ths, OWNER, STATUS.CANCELED)

  ths.defaultStatus = S.PLANNED

  return ths
}

async function planThesis(demo: DemoContext, ths: DemoProject): Promise<void> {
  const { clock } = demo

  await addDemoTask(ths, OWNER, T.INTRO, { assignee: OWNER, estimateMinutes: 240 })
  await addDemoTask(ths, OWNER, T.ANALOGUES, {
    assignee: OWNER,
    estimateMinutes: 480,
  })
  await addDemoTask(ths, OWNER, T.ARCHITECTURE, {
    assignee: OWNER,
    estimateMinutes: 900,
    dueDate: clock.dateOf(1),
    priority: 'high',
  })
  await addDemoTask(ths, OWNER, T.PLANNER, {
    assignee: OWNER,
    estimateMinutes: 1200,
    dueDate: clock.dateOf(20),
    priority: 'medium',
  })
  await addDemoTask(ths, OWNER, T.SLIDES, {
    assignee: OWNER,
    priority: 'low',
    status: S.IDEAS,
  })
  await addDemoTask(ths, OWNER, T.REFERENCES, {
    assignee: OWNER,
    dueDate: clock.dateOf(-1),
    priority: 'medium',
  })
}

async function writeThesis(demo: DemoContext, ths: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-30, 17)
  await moveDemoTask(ths, OWNER, T.INTRO, S.WRITING)

  await clock.at(-26, 18)
  await moveDemoTask(ths, OWNER, T.INTRO, S.HANDED)
  await logDemoTime(ths, OWNER, T.INTRO, -26, 200)

  await clock.at(-20, 17)
  await moveDemoTask(ths, OWNER, T.ANALOGUES, S.WRITING)

  await clock.at(-12, 16)
  await moveDemoTask(ths, OWNER, T.ANALOGUES, S.SUPERVISOR)
  await commentDemoTask(ths, OWNER, T.ANALOGUES, SUPERVISOR_COMMENT)

  await clock.at(-6, 17)
  await moveDemoTask(ths, OWNER, T.ARCHITECTURE, S.WRITING)
  await logDemoTime(ths, OWNER, T.ARCHITECTURE, -6, 180)
  await logDemoTime(ths, OWNER, T.ARCHITECTURE, -3, 150)
}

async function runStudy(demo: DemoContext): Promise<void> {
  const ths = await setUp(demo)

  await planThesis(demo, ths)
  await writeThesis(demo, ths)

  demo.registry.addProject({
    key: STUDY_KEY,
    name: STUDY_PROJECT.name,
    workspace: demo.registry.workspace(STUDY_PROJECT.workspaceKey).name,
    note: STUDY_NOTE,
  })
}

export const studyProjectScenario: DemoScenario = {
  name: 'study-project',
  run: runStudy,
}
