import { useWatch, type FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { PopoverChip } from '@atrium/ui'
import type { FormFieldChipProps } from '../../types'
import { toChipValueText } from '../../utils'

export function FormFieldChip<Values extends FieldValues>(
  props: FormFieldChipProps<Values>,
) {
  const { field, control, hasError, children } = props

  const { t, i18n } = useTranslation()

  const value: unknown = useWatch({ control, name: field.name })

  return (
    <PopoverChip
      label={t(field.label)}
      valueText={toChipValueText(field, value, t, i18n.language)}
      hasError={hasError}
    >
      {children}
    </PopoverChip>
  )
}
