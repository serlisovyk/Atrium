import {
  BACKEND,
  DESIGNER,
  DEVELOPER,
  FRONTEND,
  GUEST,
  OWNER,
  STATUS,
  TRANSLATOR,
} from './tracker.constants'
import type {
  DemoBulkTask,
  DemoLabelSpec,
  DemoProjectSpec,
  DemoTemplateSpec,
} from './demo.types'

export const WEB_KEY = 'WEB'

export const WEB_PROJECT: DemoProjectSpec = {
  workspaceKey: 'zerno',
  by: OWNER,
  key: WEB_KEY,
  name: "Сайт кав'ярні",
  description: "Сайт кав'ярні «Зерно»: меню, бронювання, блог. Канбан без спринтів.",
}

export const WEB_LABEL = {
  DESIGN: 'Дизайн',
  FRONT: 'Фронтенд',
  BACK: 'Бекенд',
  BUG: 'Баг',
  CONTENT: 'Контент',
} as const

export const WEB_LABELS: readonly DemoLabelSpec[] = [
  { name: WEB_LABEL.DESIGN, color: 'purple' },
  { name: WEB_LABEL.FRONT, color: 'blue' },
  { name: WEB_LABEL.BACK, color: 'green' },
  { name: WEB_LABEL.BUG, color: 'red' },
  { name: WEB_LABEL.CONTENT, color: 'yellow' },
]

export const BUG_TEMPLATE = 'Баг'

export const PAGE_TEMPLATE = 'Сторінка'

export const WEB_TEMPLATES: readonly DemoTemplateSpec[] = [
  {
    name: BUG_TEMPLATE,
    titlePrefix: 'Баг: ',
    description:
      '**Кроки:**\n1. \n2. \n\n**Очікувано:**\n\n**Насправді:**\n\n**Пристрій / браузер:**',
    priority: 'high',
    labels: [WEB_LABEL.BUG],
  },
  {
    name: PAGE_TEMPLATE,
    titlePrefix: 'Сторінка: ',
    description: '- [ ] Макет\n- [ ] Верстка\n- [ ] Адаптив\n- [ ] Тексти',
    priority: 'medium',
    estimateMinutes: 480,
    labels: [WEB_LABEL.FRONT],
  },
]

export const WEB_TASK = {
  SITE_MAP: 'Структура сайту і карта сторінок',
  HOME_MOCKUP: 'Макет головної у Figma',
  HOSTING: 'Налаштувати хостинг і домен',
  LOGO: 'Логотип і фірмові кольори',
  HOME_PAGE: 'Головна сторінка: верстка',
  HEADER: 'Хедер і навігація',
  PROMO_BANNER: 'Банер з акцією',
  POPULAR: 'Блок «Популярні напої»',
  FOOTER: 'Футер',
  MENU_API: 'API для меню',
  BOOKING: 'Форма бронювання столика',
  BOOKING_MODEL: 'Модель бронювання',
  BOOKING_FORM: 'Форма на сайті',
  BOOKING_MAIL: 'Лист-підтвердження',
  ABOUT_TEXTS: 'Тексти для сторінки «Про нас»',
  MOBILE: 'Адаптив для телефонів',
  PAYMENT: 'Онлайн-оплата карткою',
  BLOG: 'Блог з рецептами',
  LOYALTY: 'Програма лояльності: ідеї',
  ENGLISH: 'Англійська версія сайту',
  IPHONE_BUG: "на iPhone з'їжджає меню",
  GIFT_PAGE: 'Подарункові сертифікати',
} as const

export const WEB_BUG_KEY = `${BUG_TEMPLATE}: ${WEB_TASK.IPHONE_BUG}`

export const HOME_SUBTASKS = [
  [WEB_TASK.HEADER, 180],
  [WEB_TASK.PROMO_BANNER, 240],
  [WEB_TASK.POPULAR, 240],
  [WEB_TASK.FOOTER, 120],
] as const

export const BOOKING_SUBTASKS = [
  WEB_TASK.BOOKING_MODEL,
  WEB_TASK.BOOKING_FORM,
  WEB_TASK.BOOKING_MAIL,
] as const

export const IPHONE_BUG_BODY =
  "**Кроки:**\n1. Відкрити сайт на iPhone 13\n2. Прокрутити вниз\n\n**Очікувано:** меню лишається вгорі\n\n**Насправді:** меню з'їжджає праворуч\n\n**Пристрій / браузер:** iPhone 13, Safari"

export const GIFT_PAGE_BODY =
  '- [x] Макет\n- [ ] Верстка\n- [ ] Адаптив\n- [ ] Тексти\n\nНомінали: 200, 500 і 1000 грн.'

export const HOME_PAGE_BODY =
  'Верстка головної за макетом.\n\n- семантична розмітка\n- без бібліотек компонентів\n- **Lighthouse ≥ 90**'

export const MOCKUP_BODY =
  'Макет головної сторінки: хедер, банер з акцією, популярні напої, відгуки, футер.\n\n[Figma](https://www.figma.com/)'

const { BACKLOG, TODO, DOING, REVIEW, DONE, CANCELED } = STATUS

const { DESIGN, FRONT, BACK, CONTENT } = WEB_LABEL

const LONG_TITLE =
  "Узгодити з власником кав'ярні остаточний перелік сезонних напоїв, цін, алергенів і підписів до фотографій, щоб сторінка меню не змінювалася після запуску сайту і не потребувала правок у коді"

export const WEB_BATCH_A: readonly DemoBulkTask[] = [
  {
    title: 'Макет сторінки «Меню»',
    status: DONE,
    assignee: DESIGNER,
    priority: 'medium',
    labels: [DESIGN],
    estimate: 360,
  },
  {
    title: 'Макет сторінки «Про нас»',
    status: DONE,
    assignee: DESIGNER,
    priority: 'medium',
    labels: [DESIGN],
    estimate: 240,
  },
  {
    title: 'Макет сторінки «Контакти»',
    status: DONE,
    assignee: DESIGNER,
    priority: 'low',
    labels: [DESIGN],
    estimate: 180,
  },
  {
    title: "Фотографії інтер'єру: відбір",
    status: DONE,
    assignee: GUEST,
    priority: 'low',
    labels: [CONTENT],
  },
  {
    title: 'Налаштувати CI для сайту',
    status: DONE,
    assignee: BACKEND,
    priority: 'high',
    labels: [BACK],
    estimate: 180,
  },
  {
    title: 'Favicon і метадані',
    status: DONE,
    assignee: DESIGNER,
    priority: 'low',
    labels: [DESIGN],
    estimate: 60,
  },
  {
    title: 'Структура бази меню',
    status: DONE,
    assignee: BACKEND,
    priority: 'high',
    labels: [BACK],
    estimate: 240,
  },
  {
    title: 'Прототип мобільного меню',
    status: CANCELED,
    assignee: DESIGNER,
    priority: 'low',
    labels: [DESIGN],
  },
  {
    title: 'Банер з акцією: анімація',
    status: REVIEW,
    assignee: DEVELOPER,
    priority: 'medium',
    labels: [FRONT],
    estimate: 240,
  },
  {
    title: 'Верстка сторінки «Меню»',
    status: DOING,
    assignee: DEVELOPER,
    priority: 'high',
    labels: [FRONT],
    estimate: 480,
    dueDay: 3,
    description:
      '- [x] Розмітка\n- [x] Картки напоїв\n- [ ] Адаптив\n- [ ] Анімація появи',
  },
  {
    title: 'Верстка сторінки «Контакти»',
    status: TODO,
    assignee: DEVELOPER,
    priority: 'medium',
    labels: [FRONT],
    estimate: 180,
    dueDay: -1,
  },
  {
    title: 'Мапа на сторінці «Контакти»',
    status: TODO,
    assignee: BACKEND,
    priority: 'low',
    labels: [FRONT],
  },
  {
    title: "Форма зворотного зв'язку",
    status: TODO,
    assignee: BACKEND,
    priority: 'medium',
    labels: [BACK],
    estimate: 240,
    dueDay: 0,
  },
  {
    title: 'Тексти для сторінки «Меню»',
    status: DOING,
    assignee: GUEST,
    priority: 'medium',
    labels: [CONTENT],
    dueDay: -3,
  },
  {
    title: 'Тексти для блогу: перші три статті',
    status: TODO,
    assignee: GUEST,
    priority: 'low',
    labels: [CONTENT],
    estimate: 480,
    dueDay: 12,
  },
  { title: 'SEO: заголовки і описи', status: BACKLOG, priority: 'low' },
  {
    title: 'Sitemap і robots.txt',
    status: BACKLOG,
    assignee: BACKEND,
    priority: 'low',
    labels: [BACK],
    estimate: 60,
  },
  { title: 'Підключити аналітику відвідувань', status: BACKLOG, priority: 'medium' },
  {
    title: LONG_TITLE,
    status: TODO,
    assignee: OWNER,
    priority: 'medium',
    labels: [CONTENT],
  },
  {
    title: 'Новорічна акція ☕🎄: банер і промокод',
    status: BACKLOG,
    assignee: OWNER,
  },
]

export const WEB_BATCH_B: readonly DemoBulkTask[] = [
  {
    title: 'Сторінка «Акції»: верстка',
    status: DONE,
    assignee: DEVELOPER,
    priority: 'medium',
    labels: [FRONT],
    estimate: 300,
  },
  {
    title: 'Сторінка «Вакансії»: верстка',
    status: DONE,
    assignee: DEVELOPER,
    priority: 'low',
    labels: [FRONT],
    estimate: 240,
  },
  {
    title: 'Макет сторінки «Вакансії»',
    status: DONE,
    assignee: DESIGNER,
    priority: 'low',
    labels: [DESIGN],
    estimate: 180,
  },
  {
    title: 'Тексти для сторінки «Вакансії»',
    status: DONE,
    assignee: GUEST,
    priority: 'low',
    labels: [CONTENT],
  },
  {
    title: 'Підписка на новини: бекенд',
    status: DONE,
    assignee: BACKEND,
    priority: 'medium',
    labels: [BACK],
    estimate: 360,
  },
  {
    title: 'Шаблон листа-підтвердження',
    status: CANCELED,
    assignee: DESIGNER,
    priority: 'low',
    labels: [DESIGN],
  },
  { title: 'Лічильник відвідувань на сайті', status: CANCELED, assignee: BACKEND },
  {
    title: 'Сторінка «Доставка»: верстка',
    status: REVIEW,
    assignee: FRONTEND,
    priority: 'medium',
    labels: [FRONT],
    estimate: 300,
  },
  {
    title: 'Сторінка «Відгуки»: верстка',
    status: DOING,
    assignee: FRONTEND,
    priority: 'medium',
    labels: [FRONT],
    estimate: 360,
    dueDay: 2,
  },
  {
    title: 'Модерація відгуків',
    status: DOING,
    assignee: BACKEND,
    priority: 'medium',
    labels: [BACK],
    estimate: 480,
    dueDay: 7,
  },
  {
    title: 'Сторінка «FAQ»: верстка',
    status: TODO,
    assignee: FRONTEND,
    priority: 'low',
    labels: [FRONT],
    estimate: 180,
  },
  {
    title: 'Політика конфіденційності: тексти',
    status: TODO,
    assignee: GUEST,
    priority: 'low',
    labels: [CONTENT],
    dueDay: -6,
  },
  {
    title: 'Кеш для API меню',
    status: BACKLOG,
    assignee: BACKEND,
    priority: 'low',
    labels: [BACK],
  },
  {
    title: 'Резервні копії бази сайту',
    status: BACKLOG,
    assignee: BACKEND,
    priority: 'high',
    labels: [BACK],
    estimate: 120,
  },
]

export const WEB_BATCH_C: readonly DemoBulkTask[] = [
  {
    title: 'Пошук по меню',
    status: TODO,
    assignee: DEVELOPER,
    priority: 'medium',
    labels: [FRONT],
    estimate: 360,
    dueDay: 5,
  },
  {
    title: 'Фільтри за алергенами',
    status: TODO,
    assignee: FRONTEND,
    priority: 'high',
    labels: [FRONT],
    estimate: 300,
    dueDay: 4,
  },
  {
    title: 'Темна тема сайту',
    status: BACKLOG,
    assignee: DEVELOPER,
    priority: 'low',
    labels: [FRONT],
  },
  { title: 'Банер про файли cookie', status: BACKLOG, priority: 'low' },
  { title: 'Apple Pay на сайті', status: BACKLOG, priority: 'low', labels: [BACK] },
  {
    title: 'Оптимізація зображень',
    status: TODO,
    assignee: FRONTEND,
    priority: 'medium',
    labels: [FRONT],
    estimate: 120,
    dueDay: 1,
  },
  {
    title: 'Lighthouse: довести до 90',
    status: DOING,
    assignee: DEVELOPER,
    priority: 'high',
    labels: [FRONT],
    estimate: 240,
    dueDay: 2,
  },
  {
    title: 'Англійська версія: тексти меню',
    status: DOING,
    assignee: TRANSLATOR,
    priority: 'medium',
    labels: [CONTENT],
    estimate: 360,
  },
  {
    title: 'Англійська версія: тексти «Про нас»',
    status: TODO,
    assignee: TRANSLATOR,
    priority: 'medium',
    labels: [CONTENT],
  },
  {
    title: 'Перевірка доступності сайту',
    status: TODO,
    assignee: DESIGNER,
    priority: 'high',
    labels: [DESIGN],
    estimate: 240,
    dueDay: 0,
  },
  { title: 'Відео в шапці головної', status: BACKLOG },
]

export const WEB_NOTE =
  'a kanban without sprints: tasks in every status, labels, subtasks, links, templates, a guest, long titles; the list with pagination and filters'
