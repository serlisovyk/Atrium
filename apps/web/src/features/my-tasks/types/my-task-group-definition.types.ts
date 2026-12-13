import type { ParseKeys } from 'i18next'
import type { StatusCategory, StatusColor } from '@atrium/shared'
import type { MyTaskBoardLabelKey } from './my-task-board-label-key.types'

export type MyTaskGroupId = 'started' | 'unstarted' | 'backlog' | 'closed'

export type MyTaskGroupLabelKey = Extract<ParseKeys, `myTasks.groups.${string}`>

export interface MyTaskGroupDefinition {
  id: MyTaskGroupId
  categories: readonly StatusCategory[]
  labelKey: MyTaskGroupLabelKey
  boardLabelKey: MyTaskBoardLabelKey
  color: StatusColor
}
