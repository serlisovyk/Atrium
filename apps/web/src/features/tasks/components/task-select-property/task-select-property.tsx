import { useTranslation } from 'react-i18next'
import { SelectField } from '@atrium/ui'
import { useTaskField } from '../../hooks'
import type { TaskPropertyProps } from '../../types'

export function TaskSelectProperty({ task, projectKey, field }: TaskPropertyProps) {
  const { name, label, options = [], isDisabled = false } = field

  const { t } = useTranslation()

  const { value, hold, select, commit } = useTaskField({ task, projectKey, name })

  return (
    <SelectField
      label={t(label)}
      value={value}
      disabled={isDisabled}
      options={options.map((option) => ({
        value: option.value,
        label: 'text' in option ? option.text : t(option.label),
      }))}
      onFocus={hold}
      onChange={(event) => select(event.target.value)}
      onBlur={commit}
    />
  )
}
