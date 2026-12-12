import type { ComponentProps } from 'react'
import type { MultiSelectField } from '@atrium/ui'
import type { TaskListFilterField } from './task-list-search.types'

export interface TaskListFilterFieldView {
  field: TaskListFilterField
  label: string
  options: ComponentProps<typeof MultiSelectField>['options']
  value: string[]
}
