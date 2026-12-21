import { useController, type FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Button, CheckboxGrid } from '@atrium/ui'
import { useTranslateFieldError } from '../../hooks'
import type { FormFieldProps } from '../../types'
import { toGridCells, toGridLines, toStringList } from '../../utils'

export function CheckboxGridFormField<Values extends FieldValues>(
  props: FormFieldProps<Values>,
) {
  const { field, registration, control, error } = props
  const {
    name,
    label,
    hint,
    describedBy,
    isDisabled = false,
    options = [],
    columns = [],
  } = field

  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const {
    field: { value, onBlur },
  } = useController({ control, name })

  const rows = toGridLines(options, t)

  const gridColumns = columns.map((column) => ({
    value: column.value,
    label: t(column.label),
  }))

  const cells = toGridCells(rows, gridColumns)

  const checked = toStringList(value)

  const isAllChecked = cells.every((cell) => checked.includes(cell))

  const change = (next: string[]) => {
    void registration.onChange({
      target: { name: registration.name, value: next },
      type: 'change',
    })
  }

  return (
    <CheckboxGrid
      label={t(label)}
      rows={rows}
      columns={gridColumns}
      value={checked}
      hint={hint && t(hint.key, hint.values)}
      error={translateFieldError(error)}
      describedBy={describedBy}
      isDisabled={isDisabled}
      action={
        <Button
          variant="ghost"
          disabled={isDisabled}
          onClick={() => change(isAllChecked ? [] : cells)}
        >
          {isAllChecked ? t('forms.grid.clearAll') : t('forms.grid.selectAll')}
        </Button>
      }
      onChange={change}
      onBlur={onBlur}
    />
  )
}
