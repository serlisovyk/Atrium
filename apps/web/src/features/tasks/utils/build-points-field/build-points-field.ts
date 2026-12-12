import type { FormFieldBaseConfig } from '@shared/forms'
import { TASK_POINTS_OPTIONS } from '../../constants'
import type { PointsFieldValues } from '../../types'

export function buildPointsField(): FormFieldBaseConfig<PointsFieldValues> {
  return {
    name: 'points',
    type: 'select',
    label: 'tasks.fields.points',
    options: TASK_POINTS_OPTIONS,
  }
}
