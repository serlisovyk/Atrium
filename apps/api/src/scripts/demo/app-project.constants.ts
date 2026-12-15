import { OWNER } from './tracker.constants'
import type {
  DemoLabelSpec,
  DemoProjectSpec,
  DemoSprintSpec,
  DemoTemplateSpec,
} from './demo.types'

export const APP_KEY = 'APP'

export const APP_PROJECT: DemoProjectSpec = {
  workspaceKey: 'zerno',
  by: OWNER,
  key: APP_KEY,
  name: 'Мобільний застосунок',
  description:
    'Застосунок для замовлення кави наперед. Спринти по два тижні, story points.',
}

export const APP_LABEL = {
  IOS: 'iOS',
  ANDROID: 'Android',
  API: 'API',
  BUG: 'Баг',
  UX: 'UX',
} as const

export const APP_LABELS: readonly DemoLabelSpec[] = [
  { name: APP_LABEL.IOS, color: 'gray' },
  { name: APP_LABEL.ANDROID, color: 'green' },
  { name: APP_LABEL.API, color: 'blue' },
  { name: APP_LABEL.BUG, color: 'red' },
  { name: APP_LABEL.UX, color: 'purple' },
]

export const APP_TEMPLATE: DemoTemplateSpec = {
  name: 'Історія користувача',
  titlePrefix: '',
  description:
    'Як **…**, я хочу **…**, щоб **…**.\n\n**Критерії приймання:**\n- [ ] \n- [ ] ',
  priority: 'none',
  points: 3,
  labels: [],
}

export const APP_SPRINTS: Readonly<Record<number, DemoSprintSpec>> = {
  1: {
    name: 'Спринт 1',
    goal: 'Каркас застосунку і вхід',
    startDay: -47,
    endDay: -36,
  },
  2: { name: 'Спринт 2', goal: 'Меню і кошик', startDay: -33, endDay: -22 },
  3: { name: 'Спринт 3', goal: 'Оформлення замовлення', startDay: -19, endDay: -8 },
  4: { name: 'Спринт 4', goal: 'Оплата і бонуси', startDay: -5, endDay: 6 },
  5: { name: 'Спринт 5', goal: 'Відгуки і запуск', startDay: 7, endDay: 18 },
}

export const APP_TASK = {
  SETUP: 'Налаштувати проєкт React Native',
  LOGIN: 'Екран входу',
  SIGN_UP: 'Реєстрація через email',
  NAVIGATION: 'Навігація між екранами',
  CI: 'CI для збірок',
  ICON: 'Іконка застосунку',
  CATALOG: 'Каталог напоїв',
  DRINK_CARD: 'Картка напою',
  CART: 'Кошик',
  PUSH: 'Пуш-сповіщення: дослідження',
  CHECKOUT: 'Оформлення замовлення',
  PAYMENTS: 'Оплата Apple Pay / Google Pay',
  HISTORY: 'Історія замовлень',
  CART_BUG: 'Баг: дублюються товари в кошику',
  BONUS: 'Бонусні бали',
  PROFILE: 'Екран профілю',
  DARK: 'Темна тема',
  CRASH: 'Баг: крашиться на Android 12',
  READY: 'Сповіщення про готовність замовлення',
  PROMO: 'Промокоди',
  REVIEWS: 'Відгуки про напої',
  APP_STORE: 'Публікація в App Store',
  GOOGLE_PLAY: 'Публікація в Google Play',
  MAP: "Мапа кав'ярень",
  WIDGET: 'Віджет на головний екран',
  WATCH: 'Підтримка Apple Watch',
  EVENTS: 'Аналітика подій',
} as const

export const PUSH_CONCLUSION =
  'Висновок: Firebase Cloud Messaging для обох платформ, APNs через нього.'

export const PUSH_CONCLUSION_EDITED = `${PUSH_CONCLUSION} Токени пристроїв зберігаємо на бекенді.`

export const LOGIN_COMMENT =
  'Екран за макетом, кнопку **Увійти через Apple** додала окремим компонентом.'

export const CHECKOUT_COMMENT =
  'Оформлення працює з тестовим мерчантом, реальні платежі підключимо після верифікації.'

export const CRASH_COMMENT =
  'Причина: застарілий WebView на Android 12, оновили залежність і додали перевірку.'

export const PAYMENTS_BLOCKED =
  'Чекаємо на верифікацію мерчанта від банку, переношу в наступний спринт.'

export const APP_NOTE =
  'sprints: velocity of three finished sprints, the burndown of the active one, a planned sprint, the backlog with points'
