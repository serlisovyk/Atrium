import { enableDemoSprints, startDemoTimer } from './demo-project-settings.utils'
import {
  addDemoLabels,
  addDemoSprint,
  addDemoTask,
  addDemoTemplate,
  commentDemoTask,
  completeDemoSprint,
  createDemoProject,
  editDemoComment,
  logDemoTime,
  moveDemoTask,
  startDemoSprint,
} from './demo-projects.utils'
import {
  APP_KEY,
  APP_LABEL,
  APP_LABELS,
  APP_NOTE,
  APP_PROJECT,
  APP_SPRINTS,
  APP_TASK,
  APP_TEMPLATE,
  CHECKOUT_COMMENT,
  CRASH_COMMENT,
  LOGIN_COMMENT,
  PAYMENTS_BLOCKED,
  PUSH_CONCLUSION,
  PUSH_CONCLUSION_EDITED,
} from './app-project.constants'
import {
  BACKEND,
  DESIGNER,
  DEVELOPER,
  OWNER,
  STATUS,
  TIMER_MINUTES,
} from './tracker.constants'
import type {
  DemoContext,
  DemoProject,
  DemoScenario,
  DemoTaskFields,
  DemoTaskRef,
} from './demo.types'

const { DOING, REVIEW, DONE, BACKLOG } = STATUS

const T = APP_TASK

const { IOS, ANDROID, API, BUG, UX } = APP_LABEL

function planInSprint(
  app: DemoProject,
  who: string,
  sprint: number,
  title: string,
  points: DemoTaskFields['points'],
  fields: DemoTaskFields = {},
): Promise<DemoTaskRef> {
  return addDemoTask(app, who, title, { ...fields, points, sprint })
}

async function addSprint(app: DemoProject, number: number): Promise<void> {
  const spec = APP_SPRINTS[number]

  if (!spec) throw new Error(`The demo sprint ${number} has no data`)

  await addDemoSprint(app, OWNER, number, spec)
}

async function setUp(demo: DemoContext): Promise<DemoProject> {
  await demo.clock.at(-48, 9)

  const app = await createDemoProject(demo, APP_PROJECT)

  await enableDemoSprints(app, OWNER)
  await addDemoLabels(app, OWNER, APP_LABELS)
  await addDemoTemplate(app, OWNER, APP_TEMPLATE)

  return app
}

async function runFirstSprint(demo: DemoContext, app: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-48, 11)
  await addSprint(app, 1)
  await planInSprint(app, OWNER, 1, T.SETUP, 3, {
    assignee: BACKEND,
    labels: [IOS, ANDROID],
  })
  await planInSprint(app, OWNER, 1, T.LOGIN, 5, {
    assignee: DEVELOPER,
    labels: [UX],
  })
  await planInSprint(app, OWNER, 1, T.SIGN_UP, 5, {
    assignee: BACKEND,
    labels: [API],
  })
  await planInSprint(app, OWNER, 1, T.NAVIGATION, 3, { assignee: DEVELOPER })
  await planInSprint(app, OWNER, 1, T.CI, 2, { assignee: DESIGNER })

  await clock.at(-47, 9)
  await startDemoSprint(app, OWNER, 1)

  await clock.at(-46, 10)
  await moveDemoTask(app, BACKEND, T.SETUP, DOING)

  await clock.at(-45, 15)
  await moveDemoTask(app, BACKEND, T.SETUP, DONE)
  await logDemoTime(app, BACKEND, T.SETUP, -46, 240)
  await moveDemoTask(app, DEVELOPER, T.LOGIN, DOING)

  await clock.at(-44, 11)
  await planInSprint(app, DESIGNER, 1, T.ICON, 1, {
    assignee: DESIGNER,
    labels: [UX],
  })

  await clock.at(-43, 16)
  await moveDemoTask(app, DEVELOPER, T.LOGIN, DONE)
  await logDemoTime(app, DEVELOPER, T.LOGIN, -44, 300)
  await commentDemoTask(app, DEVELOPER, T.LOGIN, LOGIN_COMMENT)
  await moveDemoTask(app, BACKEND, T.SIGN_UP, DOING)
  await moveDemoTask(app, DESIGNER, T.ICON, DONE)

  await clock.at(-41, 14)
  await moveDemoTask(app, DEVELOPER, T.NAVIGATION, DOING)

  await clock.at(-39, 17)
  await moveDemoTask(app, BACKEND, T.SIGN_UP, DONE)
  await logDemoTime(app, BACKEND, T.SIGN_UP, -40, 360)

  await clock.at(-37, 15)
  await moveDemoTask(app, DEVELOPER, T.NAVIGATION, DONE)
  await moveDemoTask(app, DESIGNER, T.CI, DOING)
}

async function runSecondSprint(demo: DemoContext, app: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-36, 15)
  await addSprint(app, 2)
  await planInSprint(app, OWNER, 2, T.CATALOG, 8, {
    assignee: DEVELOPER,
    labels: [UX, API],
  })
  await planInSprint(app, OWNER, 2, T.DRINK_CARD, 3, { assignee: DEVELOPER })
  await planInSprint(app, OWNER, 2, T.CART, 5, { assignee: BACKEND })
  await planInSprint(app, OWNER, 2, T.PUSH, 3, { assignee: DESIGNER })

  await clock.at(-36, 17)
  await completeDemoSprint(app, OWNER, 1, 2)

  await clock.at(-33, 9)
  await startDemoSprint(app, OWNER, 2)

  await clock.at(-32, 10)
  await moveDemoTask(app, DEVELOPER, T.CATALOG, DOING)

  await clock.at(-31, 16)
  await moveDemoTask(app, DESIGNER, T.CI, DONE)
  await moveDemoTask(app, DESIGNER, T.PUSH, DOING)

  await clock.at(-28, 15)
  await moveDemoTask(app, DEVELOPER, T.CATALOG, DONE)
  await moveDemoTask(app, DESIGNER, T.PUSH, DONE)
  await logDemoTime(app, DEVELOPER, T.CATALOG, -30, 420)

  const conclusion = await commentDemoTask(app, DESIGNER, T.PUSH, PUSH_CONCLUSION)

  await clock.at(-27, 10)
  await moveDemoTask(app, DEVELOPER, T.DRINK_CARD, DOING)
  await moveDemoTask(app, BACKEND, T.CART, DOING)
  await editDemoComment(app, DESIGNER, T.PUSH, conclusion, PUSH_CONCLUSION_EDITED)

  await clock.at(-24, 16)
  await moveDemoTask(app, DEVELOPER, T.DRINK_CARD, DONE)
}

async function runThirdSprint(demo: DemoContext, app: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-22, 15)
  await addSprint(app, 3)
  await planInSprint(app, OWNER, 3, T.CHECKOUT, 8, {
    assignee: BACKEND,
    labels: [API],
  })
  await planInSprint(app, OWNER, 3, T.PAYMENTS, 8, {
    assignee: DESIGNER,
    labels: [IOS, ANDROID],
  })
  await planInSprint(app, OWNER, 3, T.HISTORY, 3, { assignee: DEVELOPER })

  await clock.at(-22, 17)
  await completeDemoSprint(app, OWNER, 2, 3)

  await clock.at(-19, 9)
  await startDemoSprint(app, OWNER, 3)

  await clock.at(-18, 11)
  await moveDemoTask(app, BACKEND, T.CART, DONE)
  await logDemoTime(app, BACKEND, T.CART, -18, 240)
  await moveDemoTask(app, BACKEND, T.CHECKOUT, DOING)

  await clock.at(-16, 10)
  await planInSprint(app, DEVELOPER, 3, T.CART_BUG, 2, {
    assignee: BACKEND,
    labels: [BUG],
    priority: 'urgent',
  })

  await clock.at(-15, 14)
  await moveDemoTask(app, BACKEND, T.CART_BUG, DONE)
  await moveDemoTask(app, DEVELOPER, T.HISTORY, DOING)
  await moveDemoTask(app, DESIGNER, T.PAYMENTS, DOING)

  await clock.at(-13, 16)
  await moveDemoTask(app, DEVELOPER, T.HISTORY, DONE)

  await clock.at(-10, 17)
  await moveDemoTask(app, BACKEND, T.CHECKOUT, DONE)
  await logDemoTime(app, BACKEND, T.CHECKOUT, -17, 300)
  await logDemoTime(app, BACKEND, T.CHECKOUT, -12, 360)
  await commentDemoTask(app, BACKEND, T.CHECKOUT, CHECKOUT_COMMENT)
  await commentDemoTask(app, DESIGNER, T.PAYMENTS, PAYMENTS_BLOCKED)
}

async function runActiveSprint(demo: DemoContext, app: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-8, 15)
  await addSprint(app, 4)
  await planInSprint(app, OWNER, 4, T.BONUS, 5, { assignee: BACKEND, labels: [API] })
  await planInSprint(app, OWNER, 4, T.PROFILE, 3, {
    assignee: DEVELOPER,
    labels: [UX],
  })
  await planInSprint(app, OWNER, 4, T.DARK, 3, { assignee: DEVELOPER, labels: [UX] })
  await planInSprint(app, OWNER, 4, T.CRASH, 2, {
    assignee: DESIGNER,
    labels: [BUG, ANDROID],
    priority: 'high',
  })
  await planInSprint(app, OWNER, 4, T.READY, 5, {
    assignee: OWNER,
    dueDate: clock.dateOf(4),
  })

  await clock.at(-8, 17)
  await completeDemoSprint(app, OWNER, 3, 4)

  await clock.at(-5, 9)
  await startDemoSprint(app, OWNER, 4)

  await clock.at(-5, 11)
  await moveDemoTask(app, DESIGNER, T.CRASH, DOING)
  await moveDemoTask(app, DEVELOPER, T.PROFILE, DOING)

  await clock.at(-4, 15)
  await moveDemoTask(app, DESIGNER, T.CRASH, DONE)
  await logDemoTime(app, DESIGNER, T.CRASH, -4, 150)
  await commentDemoTask(app, DESIGNER, T.CRASH, CRASH_COMMENT)

  await clock.at(-3, 16)
  await moveDemoTask(app, DEVELOPER, T.PROFILE, DONE)
  await moveDemoTask(app, DEVELOPER, T.DARK, DOING)

  await clock.at(-2, 10)
  await planInSprint(app, OWNER, 4, T.PROMO, 2, { assignee: BACKEND })

  await clock.at(-1, 15)
  await moveDemoTask(app, DEVELOPER, T.DARK, REVIEW)
  await moveDemoTask(app, BACKEND, T.BONUS, DOING)
  await moveDemoTask(app, OWNER, T.READY, DOING)
  await logDemoTime(app, DEVELOPER, T.DARK, -2, 180)
  await logDemoTime(app, DEVELOPER, T.DARK, -1, 120)
  await logDemoTime(app, DESIGNER, T.PAYMENTS, -3, 240)
  await logDemoTime(app, DESIGNER, T.PAYMENTS, -1, 200)
}

async function planAhead(demo: DemoContext, app: DemoProject): Promise<void> {
  await demo.clock.at(-1, 16)
  await addSprint(app, 5)
  await planInSprint(app, OWNER, 5, T.REVIEWS, 5, { assignee: DEVELOPER })
  await planInSprint(app, OWNER, 5, T.APP_STORE, 3, {
    assignee: DESIGNER,
    labels: [IOS],
  })
  await planInSprint(app, OWNER, 5, T.GOOGLE_PLAY, 3, {
    assignee: DESIGNER,
    labels: [ANDROID],
  })
  await addDemoTask(app, OWNER, T.MAP, { points: 8, labels: [UX], status: BACKLOG })
  await addDemoTask(app, OWNER, T.WIDGET, {
    points: 5,
    labels: [IOS],
    status: BACKLOG,
  })
  await addDemoTask(app, OWNER, T.WATCH, {
    points: 13,
    labels: [IOS],
    priority: 'low',
    status: BACKLOG,
  })
  await addDemoTask(app, OWNER, T.EVENTS, { priority: 'medium', status: BACKLOG })
}

async function runApp(demo: DemoContext): Promise<void> {
  const app = await setUp(demo)

  await runFirstSprint(demo, app)
  await runSecondSprint(demo, app)
  await runThirdSprint(demo, app)
  await runActiveSprint(demo, app)
  await planAhead(demo, app)

  await startDemoTimer(app, OWNER, T.READY, TIMER_MINUTES)

  demo.registry.addProject({
    key: APP_KEY,
    name: APP_PROJECT.name,
    workspace: demo.registry.workspace(APP_PROJECT.workspaceKey).name,
    note: APP_NOTE,
  })
}

export const appProjectScenario: DemoScenario = { name: 'app-project', run: runApp }
