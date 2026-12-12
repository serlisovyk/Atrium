import type { Member, Status } from '@atrium/shared'
import type { FormFieldSelectOption } from '@shared/forms'
import type { EstimateUnits } from './estimate.types'
import type { TaskAccess } from './task-access.types'

export interface TaskFieldsContext {
  statuses: readonly Status[]
  assignees: readonly Member[]
  access: TaskAccess
  hasPoints: boolean
  units: EstimateUnits
  sprintOptions?: readonly FormFieldSelectOption[]
}
