import type { FormFieldBaseConfig, FormFieldTextOption } from '@shared/forms'
import { ESTIMATE_PRESET_MINUTES } from '../../constants'
import type { EstimateFieldValues, EstimateUnits } from '../../types'
import { formatEstimate } from '../format-estimate'

export function buildEstimateField(
  units: EstimateUnits,
): FormFieldBaseConfig<EstimateFieldValues> {
  return {
    name: 'estimate',
    type: 'combobox',
    label: 'tasks.fields.estimate',
    options: ESTIMATE_PRESET_MINUTES.map<FormFieldTextOption>((minutes) => ({
      value: String(minutes),
      text: formatEstimate(minutes, units),
    })),
  }
}
