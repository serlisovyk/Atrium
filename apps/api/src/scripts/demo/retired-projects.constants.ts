import { OWNER } from './tracker.constants'
import type { DemoProjectSpec } from './demo.types'

export const ARCHIVED_KEY = 'PROMO'

export const ARCHIVED_PROJECT: DemoProjectSpec = {
  workspaceKey: 'zerno',
  by: OWNER,
  key: ARCHIVED_KEY,
  name: 'Лендінг літньої акції',
  description: 'Завершений проєкт, в архіві: лише перегляд.',
}

export const ARCHIVED_TASKS = {
  LANDING: 'Лендінг з таймером акції',
  MAILING: 'Розсилка для клієнтів',
} as const

export const ARCHIVED_NOTE =
  'archived: read only, in the archive tab of the projects'

export const DELETED_KEY = 'OLD'

export const DELETED_PROJECT: DemoProjectSpec = {
  workspaceKey: 'zerno',
  by: OWNER,
  key: DELETED_KEY,
  name: 'Тестовий проєкт (видалено)',
  description: 'Спроба канбана, яку прибрали.',
}

export const DELETED_TASK = 'Спробувати канбан'

export const DELETED_NOTE =
  'deleted: not in the lists, only the creation and the deletion in the journal'
