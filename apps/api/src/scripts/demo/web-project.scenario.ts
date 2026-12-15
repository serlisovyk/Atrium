import { TASK_LINK_TYPE } from '@atrium/shared'
import { addDemoBulk, closeDemoBulk } from './demo-bulk.utils'
import {
  addDemoGuest,
  addDemoLabels,
  addDemoTask,
  addDemoTaskFromTemplate,
  addDemoTemplate,
  changeDemoTask,
  commentDemoTask,
  createDemoProject,
  editDemoComment,
  linkDemoTasks,
  logDemoTime,
  moveDemoTask,
} from './demo-projects.utils'
import {
  BACKEND,
  DESIGNER,
  DEVELOPER,
  GUEST,
  OWNER,
  STATUS,
} from './tracker.constants'
import {
  BOOKING_SUBTASKS,
  BUG_TEMPLATE,
  GIFT_PAGE_BODY,
  HOME_PAGE_BODY,
  HOME_SUBTASKS,
  IPHONE_BUG_BODY,
  MOCKUP_BODY,
  PAGE_TEMPLATE,
  WEB_BATCH_A,
  WEB_BATCH_B,
  WEB_BATCH_C,
  WEB_BUG_KEY,
  WEB_KEY,
  WEB_LABEL,
  WEB_LABELS,
  WEB_NOTE,
  WEB_PROJECT,
  WEB_TASK,
  WEB_TEMPLATES,
} from './web-project.constants'
import type { DemoContext, DemoProject, DemoScenario } from './demo.types'

const { DOING, REVIEW, DONE, CANCELED, BACKLOG } = STATUS

const T = WEB_TASK

const { DESIGN, FRONT, BACK, CONTENT } = WEB_LABEL

async function setUp(demo: DemoContext): Promise<DemoProject> {
  await demo.clock.at(-35, 9)

  const web = await createDemoProject(demo, WEB_PROJECT)

  await addDemoLabels(web, OWNER, WEB_LABELS)

  for (const template of WEB_TEMPLATES) {
    await addDemoTemplate(web, OWNER, template)
  }

  return web
}

async function workEarly(demo: DemoContext, web: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-35, 10)
  await addDemoTask(web, OWNER, T.SITE_MAP, {
    assignee: OWNER,
    priority: 'high',
    estimateMinutes: 180,
    labels: [CONTENT],
  })
  await addDemoTask(web, OWNER, T.HOME_MOCKUP, {
    assignee: DESIGNER,
    priority: 'high',
    estimateMinutes: 600,
    labels: [DESIGN],
  })
  await addDemoTask(web, DESIGNER, T.HOSTING, {
    assignee: BACKEND,
    priority: 'medium',
    estimateMinutes: 120,
    labels: [BACK],
  })
  await addDemoTask(web, DESIGNER, T.LOGO, {
    assignee: DESIGNER,
    priority: 'medium',
    estimateMinutes: 360,
    labels: [DESIGN],
  })

  await clock.at(-34, 11)
  await moveDemoTask(web, OWNER, T.SITE_MAP, DOING)
  await moveDemoTask(web, DESIGNER, T.HOME_MOCKUP, DOING)

  await clock.at(-33, 15)
  await moveDemoTask(web, OWNER, T.SITE_MAP, DONE)
  await logDemoTime(
    web,
    OWNER,
    T.SITE_MAP,
    -33,
    150,
    'Карта сторінок і користувацькі сценарії',
  )

  await clock.at(-32, 10)
  await moveDemoTask(web, BACKEND, T.HOSTING, DOING)

  await clock.at(-32, 16)
  await moveDemoTask(web, BACKEND, T.HOSTING, DONE)
  await logDemoTime(web, BACKEND, T.HOSTING, -32, 90, 'DNS і SSL')
  await commentDemoTask(
    web,
    BACKEND,
    T.HOSTING,
    "Домен `zerno.coffee` підключено, сертифікат Let's Encrypt оновлюється сам.",
  )

  await clock.at(-31, 12)
  await addDemoGuest(web, OWNER, GUEST)
}

async function workOnMockup(demo: DemoContext, web: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-30, 10)
  await moveDemoTask(web, DESIGNER, T.LOGO, DOING)

  await clock.at(-29, 14)

  const firstComment = await commentDemoTask(
    web,
    DESIGNER,
    T.HOME_MOCKUP,
    'Перша версія готова, посилання на Figma в описі. Подивіться, будь ласка, банер з акцією.',
  )

  await changeDemoTask(web, DESIGNER, T.HOME_MOCKUP, { description: MOCKUP_BODY })
  await logDemoTime(web, DESIGNER, T.HOME_MOCKUP, -30, 240, 'Вайрфрейми')
  await logDemoTime(web, DESIGNER, T.HOME_MOCKUP, -29, 300, 'Візуал')

  await clock.at(-29, 16)
  await commentDemoTask(
    web,
    GUEST,
    T.HOME_MOCKUP,
    'Дуже подобається! Тільки банер хочеться теплішим, ближче до кольору кави.',
  )

  await clock.at(-28, 11)
  await commentDemoTask(
    web,
    DESIGNER,
    T.HOME_MOCKUP,
    'Оновив банер, тепер у теплих тонах.',
  )
  await moveDemoTask(web, DESIGNER, T.HOME_MOCKUP, REVIEW)

  await clock.at(-28, 12)
  await editDemoComment(
    web,
    DESIGNER,
    T.HOME_MOCKUP,
    firstComment,
    'Перша версія готова, посилання на Figma в описі. Подивіться, будь ласка, банер з акцією і хедер.',
  )

  await clock.at(-27, 10)
  await moveDemoTask(web, OWNER, T.HOME_MOCKUP, DONE)

  await clock.at(-26, 15)
  await moveDemoTask(web, DESIGNER, T.LOGO, DONE)
  await logDemoTime(web, DESIGNER, T.LOGO, -27, 180)
  await logDemoTime(web, DESIGNER, T.LOGO, -26, 120)
}

async function startMainPage(demo: DemoContext, web: DemoProject): Promise<void> {
  await demo.clock.at(-25, 9)

  await addDemoTask(web, OWNER, T.HOME_PAGE, {
    assignee: DEVELOPER,
    priority: 'urgent',
    estimateMinutes: 960,
    dueDate: demo.clock.dateOf(2),
    labels: [FRONT],
    description: HOME_PAGE_BODY,
  })

  for (const [title, minutes] of HOME_SUBTASKS) {
    await addDemoTask(web, DEVELOPER, title, {
      parent: T.HOME_PAGE,
      assignee: DEVELOPER,
      estimateMinutes: minutes,
    })
  }

  await addDemoTask(web, BACKEND, T.MENU_API, {
    assignee: BACKEND,
    priority: 'high',
    estimateMinutes: 720,
    labels: [BACK],
    dueDate: demo.clock.dateOf(5),
  })

  await demo.clock.at(-24, 10)
  await moveDemoTask(web, DEVELOPER, T.HOME_PAGE, DOING)
  await moveDemoTask(web, DEVELOPER, T.HEADER, DOING)
}

async function workOnMainPage(demo: DemoContext, web: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-22, 16)
  await moveDemoTask(web, DEVELOPER, T.HEADER, DONE)
  await logDemoTime(web, DEVELOPER, T.HEADER, -24, 120)
  await logDemoTime(web, DEVELOPER, T.HEADER, -22, 90)

  await clock.at(-21, 10)
  await moveDemoTask(web, DEVELOPER, T.PROMO_BANNER, DOING)
  await moveDemoTask(web, BACKEND, T.MENU_API, DOING)

  await clock.at(-18, 17)
  await moveDemoTask(web, DEVELOPER, T.PROMO_BANNER, DONE)
  await logDemoTime(web, DEVELOPER, T.PROMO_BANNER, -21, 180)
  await logDemoTime(web, DEVELOPER, T.PROMO_BANNER, -18, 120)
  await logDemoTime(web, BACKEND, T.MENU_API, -21, 240, 'Модель даних')
  await logDemoTime(web, BACKEND, T.MENU_API, -19, 300, 'Ендпоїнти і фільтри')
}

async function askAboutPrices(demo: DemoContext, web: DemoProject): Promise<void> {
  await demo.clock.at(-15, 11)
  await moveDemoTask(web, DEVELOPER, T.POPULAR, DOING)
  await commentDemoTask(
    web,
    DEVELOPER,
    T.MENU_API,
    'Тарасе, а `GET /menu` віддає ціни в копійках чи в гривнях?',
  )

  await demo.clock.at(-15, 12)
  await commentDemoTask(
    web,
    BACKEND,
    T.MENU_API,
    'В копійках, ціле число. Форматування на фронті.',
  )
}

async function planFreshWork(demo: DemoContext, web: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-14, 9)
  await addDemoTask(web, OWNER, T.BOOKING, {
    assignee: BACKEND,
    priority: 'medium',
    estimateMinutes: 360,
    labels: [BACK, FRONT],
    dueDate: clock.dateOf(9),
  })

  for (const title of BOOKING_SUBTASKS) {
    await addDemoTask(web, BACKEND, title, { parent: T.BOOKING, assignee: BACKEND })
  }

  await addDemoTask(web, OWNER, T.ABOUT_TEXTS, {
    assignee: GUEST,
    priority: 'medium',
    dueDate: clock.dateOf(-5),
    labels: [CONTENT],
    description:
      "Історія кав'ярні, команда, фото залу. Надія надсилає тексти, ми верстаємо.\n\n- [ ] Історія\n- [ ] Команда\n- [ ] Фото залу",
  })
  await addDemoTask(web, OWNER, T.MOBILE, {
    assignee: DEVELOPER,
    priority: 'high',
    estimateMinutes: 480,
    labels: [FRONT],
  })
  await addDemoTask(web, OWNER, T.PAYMENT, { priority: 'low', labels: [BACK] })
  await addDemoTask(web, OWNER, T.BLOG, {
    priority: 'low',
    labels: [CONTENT],
    status: BACKLOG,
  })
  await addDemoTask(web, OWNER, T.LOYALTY, { priority: 'none', status: BACKLOG })
  await addDemoTask(web, DESIGNER, T.ENGLISH, {
    priority: 'low',
    estimateMinutes: 600,
    status: BACKLOG,
  })

  await linkDemoTasks(web, OWNER, T.MENU_API, TASK_LINK_TYPE.BLOCKS, T.POPULAR)
  await linkDemoTasks(web, OWNER, T.MOBILE, TASK_LINK_TYPE.RELATES, T.HOME_PAGE)
}

async function workOnFreshTasks(demo: DemoContext, web: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-12, 10)
  await moveDemoTask(web, DEVELOPER, T.MOBILE, DOING)

  await clock.at(-10, 14)
  await moveDemoTask(web, OWNER, T.PAYMENT, CANCELED)
  await commentDemoTask(
    web,
    OWNER,
    T.PAYMENT,
    'Скасовуємо: оплата буде в мобільному застосунку (проєкт **APP**), на сайті лише бронювання.',
  )

  await clock.at(-9, 16)
  await moveDemoTask(web, DEVELOPER, T.MOBILE, REVIEW)
  await logDemoTime(web, DEVELOPER, T.MOBILE, -12, 240)
  await logDemoTime(web, DEVELOPER, T.MOBILE, -10, 210)
}

async function fixTheBug(demo: DemoContext, web: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-6, 11)
  await addDemoTaskFromTemplate(
    web,
    OWNER,
    BUG_TEMPLATE,
    T.IPHONE_BUG,
    IPHONE_BUG_BODY,
  )

  await clock.at(-6, 13)
  await changeDemoTask(web, OWNER, WEB_BUG_KEY, {
    assignee: DEVELOPER,
    priority: 'urgent',
  })

  await clock.at(-5, 15)
  await moveDemoTask(web, DEVELOPER, WEB_BUG_KEY, DONE)
  await commentDemoTask(
    web,
    DEVELOPER,
    WEB_BUG_KEY,
    'Виправлено: `position: sticky` замість `fixed` і `100dvh`.',
  )
  await logDemoTime(web, DEVELOPER, WEB_BUG_KEY, -5, 75)
}

async function recentWork(demo: DemoContext, web: DemoProject): Promise<void> {
  const { clock } = demo

  await clock.at(-4, 10)

  const reminder = await commentDemoTask(
    web,
    OWNER,
    T.ABOUT_TEXTS,
    'Надіє, нагадую про тексти: термін минув, верстка чекає.',
  )

  await clock.at(-4, 12)
  await moveDemoTask(web, GUEST, T.ABOUT_TEXTS, DOING)
  await commentDemoTask(web, GUEST, T.ABOUT_TEXTS, 'Дякую, надішлю завтра вранці.')

  await clock.at(-3, 9)
  await changeDemoTask(web, OWNER, T.BOOKING, {
    priority: 'high',
    dueDate: clock.dateOf(6),
  })
  await editDemoComment(
    web,
    OWNER,
    T.ABOUT_TEXTS,
    reminder,
    'Надіє, нагадую про тексти: термін минув, верстка чекає. Потрібні лише історія і команда.',
  )

  await clock.at(-2, 11)
  await changeDemoTask(web, DEVELOPER, T.HOME_PAGE, { estimateMinutes: 1200 })
  await commentDemoTask(
    web,
    DEVELOPER,
    T.HOME_PAGE,
    'Збільшила оцінку: блок відгуків виявився складнішим, ніж у макеті.',
  )
  await logDemoTime(web, DEVELOPER, T.POPULAR, -2, 200)

  await clock.at(-1, 16)
  await logDemoTime(web, DEVELOPER, T.POPULAR, -1, 150)
  await logDemoTime(web, BACKEND, T.MENU_API, -1, 180, 'Пагінація')
}

async function runWeb(demo: DemoContext): Promise<void> {
  const { clock } = demo

  const web = await setUp(demo)

  await workEarly(demo, web)
  await workOnMockup(demo, web)
  await startMainPage(demo, web)

  await clock.at(-23, 12)
  await addDemoBulk(web, OWNER, WEB_BATCH_A)

  await workOnMainPage(demo, web)

  await clock.at(-20, 11)
  await closeDemoBulk(web, WEB_BATCH_A)

  await clock.at(-17, 10)
  await addDemoBulk(web, OWNER, WEB_BATCH_B)

  await askAboutPrices(demo, web)
  await planFreshWork(demo, web)
  await workOnFreshTasks(demo, web)

  await clock.at(-8, 10)
  await addDemoBulk(web, OWNER, WEB_BATCH_C)
  await addDemoTaskFromTemplate(
    web,
    OWNER,
    PAGE_TEMPLATE,
    T.GIFT_PAGE,
    GIFT_PAGE_BODY,
  )

  await clock.at(-8, 15)
  await closeDemoBulk(web, WEB_BATCH_B)

  await fixTheBug(demo, web)
  await recentWork(demo, web)

  demo.registry.addProject({
    key: WEB_KEY,
    name: WEB_PROJECT.name,
    workspace: demo.registry.workspace(WEB_PROJECT.workspaceKey).name,
    note: WEB_NOTE,
  })
}

export const webProjectScenario: DemoScenario = { name: 'web-project', run: runWeb }
