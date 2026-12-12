import { useTranslation } from 'react-i18next'
import { TextField } from '@atrium/ui'
import { useTaskField } from '../../hooks'
import type { TaskPropertyProps } from '../../types'

export function TaskTextProperty({ task, projectKey, field }: TaskPropertyProps) {
  const { name, type, label, hint, autoComplete, isDisabled = false } = field

  const { t } = useTranslation()

  const { value, error, hold, change, commit, handleKeyDown } = useTaskField({
    task,
    projectKey,
    name,
  })

  return (
    <TextField
      type={type}
      label={t(label)}
      hint={hint && t(hint.key, hint.values)}
      error={error}
      value={value}
      autoComplete={autoComplete}
      disabled={isDisabled}
      onFocus={hold}
      onChange={(event) => change(event.target.value)}
      onBlur={commit}
      onKeyDown={handleKeyDown}
    />
  )
}
