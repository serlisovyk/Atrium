import type { DemoProjectSpec } from './demo.types'

export const DIPLOMA_PROJECT_KEY = 'LIT'

export const DIPLOMA_PROJECT: DemoProjectSpec = {
  workspaceKey: 'diploma',
  by: 'maksym',
  key: DIPLOMA_PROJECT_KEY,
  name: 'Огляд літератури',
  description: 'Спільний огляд джерел до дипломних робіт групи.',
}

export const LIT_TASK = {
  SOURCES: 'Знайти 20 джерел за темою',
  ANNOTATIONS: 'Анотації до джерел',
  TABLE: 'Порівняльна таблиця підходів',
  SCHEME: 'Схема огляду літератури',
  INTRO: 'Вступ до огляду',
  CITATIONS: 'Перевірка цитувань',
  GOST: 'Список літератури за ДСТУ',
  SUMMARY: 'Підсумок розділу',
} as const

export const LIT_NOTE =
  'a project of the second workspace, for the workspace switcher: «Мої задачі» show only the open workspace'

export const LEAD = 'maksym'
