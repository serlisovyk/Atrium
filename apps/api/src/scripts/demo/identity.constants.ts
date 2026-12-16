import { toDemoEmail } from './demo.utils'
import type { DemoPersonSpec } from './demo.types'

export const ADMIN_NAME = 'Адміністратор сервера'

export const ADMIN_LOGIN_NOTE = {
  role: 'server admin',
  note: 'users with bans and reset links, the audit log of accounts, the pagination of the user list',
}

export const COLLEAGUE_SPECS: readonly DemoPersonSpec[] = [
  { key: 'colleague-1', email: toDemoEmail('daryna'), name: 'Дарина Гончар' },
  { key: 'colleague-2', email: toDemoEmail('yeva'), name: 'Єва Олійник' },
  { key: 'colleague-3', email: toDemoEmail('nazar'), name: 'Назар Кравець' },
  { key: 'colleague-4', email: toDemoEmail('marta'), name: 'Марта Бондар' },
  { key: 'colleague-5', email: toDemoEmail('roman'), name: 'Роман Мазур' },
  { key: 'colleague-6', email: toDemoEmail('oksana'), name: 'Оксана Руденко' },
  { key: 'colleague-7', email: toDemoEmail('sviatoslav'), name: 'Святослав Павлюк' },
  { key: 'colleague-8', email: toDemoEmail('khrystyna'), name: 'Христина Поліщук' },
]

export const STORY_SPECS: readonly DemoPersonSpec[] = [
  {
    key: 'olena',
    email: toDemoEmail('olena'),
    name: 'Олена Мельник',
    login: {
      role: 'owner of Зерно, member of Дипломна робота',
      note: 'every role in the members list, a full journal, invites of every kind, the workspace switcher, the boards, the sprints, a running timer and the bell with unread notifications',
    },
  },
  {
    key: 'taras',
    email: toDemoEmail('taras'),
    name: 'Тарас Бойко',
    login: {
      role: 'admin of Зерно, admin of Дипломна робота',
      note: 'the founder who handed the ownership over: the transfer in the journal, tasks of the backend',
    },
  },
  {
    key: 'andrii',
    email: toDemoEmail('andrii'),
    name: 'Андрій Шевчук',
    login: {
      role: 'member of both workspaces',
      note: 'the view of an ordinary member, the designer of the studio: assigned tasks, time, unread notifications about a task they made',
    },
  },
  {
    key: 'sofiia',
    email: toDemoEmail('sofiia'),
    name: 'Софія Ковальчук',
    login: {
      role: 'admin of Зерно, guest of Дипломна робота',
      note: 'a promoted member; two roles in two workspaces, the developer of the site and the app',
    },
  },
  {
    key: 'bohdan',
    email: toDemoEmail('bohdan'),
    name: 'Богдан Лисенко',
    login: {
      role: 'member of Зерно',
      note: 'a role that went member, guest, member again',
    },
  },
  {
    key: 'emma',
    email: toDemoEmail('emma'),
    name: 'Emma Carter',
    profile: { language: 'en' },
    login: { role: 'member of Зерно', note: 'the English interface' },
  },
  {
    key: 'nadiia',
    email: toDemoEmail('nadiia'),
    name: 'Надія Гриценко',
    login: {
      role: 'guest of Зерно',
      note: 'the client of the studio, a guest of the project WEB: sees only that project',
    },
  },
  { key: 'yurii', email: toDemoEmail('yurii'), name: 'Юрій Савчук' },
  { key: 'kateryna', email: toDemoEmail('kateryna'), name: 'Катерина Мороз' },
  {
    key: 'maksym',
    email: toDemoEmail('maksym'),
    name: 'Максим Остапчук',
    login: {
      role: 'owner of Дипломна робота',
      note: 'another workspace with another owner and its small project LIT',
    },
  },
  {
    key: 'viktoriia',
    email: toDemoEmail('viktoriia'),
    name: 'Вікторія Зайченко',
    login: {
      role: 'no workspace',
      note: 'the first login: an account with nothing yet',
    },
  },
  {
    key: 'oleksii',
    email: toDemoEmail('oleksii'),
    name: 'Олексій Нічний',
    profile: { theme: 'dark' },
    login: { role: 'member of Дипломна робота', note: 'the dark theme' },
  },
  {
    key: 'lubov',
    email: toDemoEmail('lubov'),
    name: 'Любов Зорова',
    profile: {
      textSize: 'xlarge',
      highContrast: true,
      underlineLinks: true,
      reduceMotion: true,
    },
    login: {
      role: 'member of Дипломна робота',
      note: 'large text, high contrast, underlined links, less motion',
    },
  },
  {
    key: 'long-name',
    email: toDemoEmail('long.name'),
    name: 'Олександра-Вікторія Святославівна Кравченко-Шевченко-Мельниченко 🌻☕',
    login: {
      role: 'member of Дипломна робота',
      note: 'a long name with emoji in the lists, the header and the journal',
    },
  },
]

export const BANNED_SPEC: DemoPersonSpec = {
  key: 'boris',
  email: toDemoEmail('boris'),
  name: 'Борис Порушник',
  login: {
    role: 'banned, member of Дипломна робота',
    note: 'cannot log in; the ban and its reason in the admin pages',
  },
}

export const UNBANNED_SPEC: DemoPersonSpec = {
  key: 'lesia',
  email: toDemoEmail('lesia'),
  name: 'Леся Поновлена',
  login: {
    role: 'banned and unbanned',
    note: 'two events in the audit log of the admin',
  },
}

export const PENDING_RESET_SPEC: DemoPersonSpec = {
  key: 'pavlo',
  email: toDemoEmail('pavlo'),
  name: 'Павло Забудько',
  login: { role: 'a reset link waiting', note: 'an unused password reset link' },
}

export const USED_RESET_SPEC: DemoPersonSpec = {
  key: 'ihor',
  email: toDemoEmail('ihor'),
  name: 'Ігор Скинув',
  login: {
    role: 'a reset link used',
    note: 'the password was reset: an event in the audit log',
  },
}

export const BAN_REASON = 'Розсилка спаму в коментарях'

export const TEMPORARY_BAN_REASON = 'Тимчасове блокування до з’ясування обставин'
