import type { TaskPropertyProps } from '../../types'
import { TaskSelectProperty } from '../task-select-property'
import { TaskTextProperty } from '../task-text-property'

export function TaskProperty(props: TaskPropertyProps) {
  if (props.field.type === 'select') return <TaskSelectProperty {...props} />

  return <TaskTextProperty {...props} />
}
