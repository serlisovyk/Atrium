import { useTranslation } from 'react-i18next'
import { ComboboxField } from '@atrium/ui'
import { toComboboxOptions } from '@shared/forms'
import { useTaskField } from '../../hooks'
import type { TaskPropertyProps } from '../../types'

export function TaskComboboxProperty({
  task,
  projectKey,
  field,
}: TaskPropertyProps) {
  const { name, label, options = [], isDisabled = false } = field

  const { t } = useTranslation()

  const { value, error, change, select, commit, handleKeyDown } = useTaskField({
    task,
    projectKey,
    name,
  })

  return (
    <ComboboxField
      label={t(label)}
      options={toComboboxOptions(options, t)}
      value={value}
      error={error}
      disabled={isDisabled}
      onChange={change}
      onChoose={(option) => select(option.label)}
      onKeyDown={handleKeyDown}
      onBlur={commit}
    />
  )
}
