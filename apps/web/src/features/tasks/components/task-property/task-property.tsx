import type { TaskPropertyProps } from '../../types'
import { TaskComboboxProperty } from '../task-combobox-property'
import { TaskDateProperty } from '../task-date-property'
import { TaskSelectProperty } from '../task-select-property'
import { TaskTextProperty } from '../task-text-property'

export function TaskProperty(props: TaskPropertyProps) {
  switch (props.field.type) {
    case 'select':
      return <TaskSelectProperty {...props} />
    case 'combobox':
      return <TaskComboboxProperty {...props} />
    case 'date':
      return <TaskDateProperty {...props} />
    default:
      return <TaskTextProperty {...props} />
  }
}
