import {
  addDemoTask,
  commentDemoTask,
  createDemoProject,
  logDemoTime,
  moveDemoTask,
} from './demo-projects.utils'
import {
  DIPLOMA_PROJECT,
  DIPLOMA_PROJECT_KEY,
  LIT_NOTE,
  LIT_TASK,
} from './diploma-project.constants'
import { STATUS } from './tracker.constants'
import type { DemoContext, DemoScenario } from './demo.types'

const T = LIT_TASK

const { DOING, DONE, BACKLOG } = STATUS

const LEAD = 'maksym'

async function runDiploma(demo: DemoContext): Promise<void> {
  const { clock } = demo

  await clock.at(-30, 10)

  const lit = await createDemoProject(demo, DIPLOMA_PROJECT)

  await addDemoTask(lit, LEAD, T.SOURCES, {
    assignee: 'olena',
    priority: 'high',
    estimateMinutes: 480,
  })
  await addDemoTask(lit, LEAD, T.ANNOTATIONS, {
    assignee: 'andrii',
    priority: 'medium',
    estimateMinutes: 600,
  })
  await addDemoTask(lit, LEAD, T.TABLE, {
    assignee: 'oleksii',
    priority: 'medium',
    dueDate: clock.dateOf(3),
  })
  await addDemoTask(lit, LEAD, T.SCHEME, { assignee: 'lubov' })
  await addDemoTask(lit, LEAD, T.INTRO, { assignee: 'kateryna', status: BACKLOG })
  await addDemoTask(lit, LEAD, T.CITATIONS, {
    assignee: 'olena',
    priority: 'low',
    status: BACKLOG,
  })
  await addDemoTask(lit, LEAD, T.GOST, {
    assignee: 'andrii',
    dueDate: clock.dateOf(-1),
  })
  await addDemoTask(lit, LEAD, T.SUMMARY, { assignee: LEAD, status: BACKLOG })

  await clock.at(-22, 14)
  await moveDemoTask(lit, 'olena', T.SOURCES, DOING)

  await clock.at(-15, 16)
  await moveDemoTask(lit, 'olena', T.SOURCES, DONE)
  await logDemoTime(lit, 'olena', T.SOURCES, -16, 240)
  await commentDemoTask(
    lit,
    'olena',
    T.SOURCES,
    'Знайшла 23 джерела, 6 з них англійською.',
  )
  await moveDemoTask(lit, 'andrii', T.ANNOTATIONS, DOING)

  await clock.at(-8, 15)
  await moveDemoTask(lit, 'andrii', T.ANNOTATIONS, DONE)
  await logDemoTime(lit, 'andrii', T.ANNOTATIONS, -9, 300)
  await moveDemoTask(lit, 'oleksii', T.TABLE, DOING)

  await clock.at(-3, 11)
  await logDemoTime(lit, 'oleksii', T.TABLE, -3, 120)
  await commentDemoTask(
    lit,
    'oleksii',
    T.TABLE,
    'Таблиця майже готова, лишилось порівняти витрати.',
  )

  demo.registry.addProject({
    key: DIPLOMA_PROJECT_KEY,
    name: DIPLOMA_PROJECT.name,
    workspace: demo.registry.workspace(DIPLOMA_PROJECT.workspaceKey).name,
    note: LIT_NOTE,
  })
}

export const diplomaProjectScenario: DemoScenario = {
  name: 'diploma-project',
  run: runDiploma,
}
