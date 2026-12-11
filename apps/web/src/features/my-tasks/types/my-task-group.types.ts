import type {
  MyTaskGroupId,
  MyTaskGroupLabelKey,
} from './my-task-group-definition.types'
import type { MyTaskItem } from './my-task-item.types'

export interface MyTaskGroup {
  id: MyTaskGroupId
  labelKey: MyTaskGroupLabelKey
  items: MyTaskItem[]
}
