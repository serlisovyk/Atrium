import type { ParseKeys } from 'i18next'
import type { StatusCategory } from '@atrium/shared'

export type MyTaskGroupId = 'started' | 'unstarted' | 'backlog' | 'closed'

export type MyTaskGroupLabelKey = Extract<ParseKeys, `myTasks.groups.${string}`>

export interface MyTaskGroupDefinition {
  id: MyTaskGroupId
  categories: readonly StatusCategory[]
  labelKey: MyTaskGroupLabelKey
}
