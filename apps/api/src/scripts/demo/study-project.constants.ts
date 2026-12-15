import { OWNER } from './tracker.constants'
import type { DemoProjectSpec } from './demo.types'

export const STUDY_KEY = 'THS'

export const STUDY_PROJECT: DemoProjectSpec = {
  workspaceKey: 'zerno',
  by: OWNER,
  key: STUDY_KEY,
  name: 'Дипломна робота',
  description: 'Особистий навчальний проєкт: свої статуси замість стандартних.',
}

export const STUDY_STATUS = {
  IDEAS: 'Ідеї',
  PLANNED: 'Заплановано',
  WRITING: 'Пишу',
  SUPERVISOR: 'У керівника',
  HANDED: 'Здано',
} as const

export const STUDY_TASK = {
  INTRO: 'Вступ і актуальність',
  ANALOGUES: 'Огляд аналогів: Linear, Jira, Trello',
  ARCHITECTURE: 'Розділ 2: архітектура системи',
  PLANNER: 'Алгоритм планувальника',
  SLIDES: 'Презентація до захисту',
  REFERENCES: 'Список літератури',
} as const

export const SUPERVISOR_COMMENT = 'Надіслала керівнику, чекаю на правки.'

export const STUDY_NOTE =
  'its own statuses (Ідеї, Заплановано, Пишу, У керівника, Здано), no canceled one; a personal project of one person'
