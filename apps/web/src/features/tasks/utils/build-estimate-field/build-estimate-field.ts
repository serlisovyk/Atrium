import { TASK_ESTIMATE_STEP_MINUTES } from '@atrium/shared'
import type { FormFieldBaseConfig } from '@shared/forms'
import type { EstimateFieldValues } from '../../types'

export function buildEstimateField(): FormFieldBaseConfig<EstimateFieldValues> {
  return {
    name: 'estimate',
    type: 'text',
    label: 'tasks.fields.estimate',
    hint: {
      key: 'tasks.create.estimateHint',
      values: { min: TASK_ESTIMATE_STEP_MINUTES },
    },
    autoComplete: 'off',
  }
}
