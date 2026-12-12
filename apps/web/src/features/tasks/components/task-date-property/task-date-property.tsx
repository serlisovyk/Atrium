import { useTranslation } from 'react-i18next'
import { DateField } from '@atrium/ui'
import { useDateFieldLabels } from '@shared/forms'
import { useTaskField } from '../../hooks'
import type { TaskPropertyProps } from '../../types'

export function TaskDateProperty({ task, projectKey, field }: TaskPropertyProps) {
  const { name, label, isDisabled = false } = field

  const { t } = useTranslation()

  const { locale, labels, placeholder } = useDateFieldLabels()

  const { value, error, select, commit } = useTaskField({ task, projectKey, name })

  return (
    <DateField
      label={t(label)}
      value={value}
      locale={locale}
      labels={labels}
      placeholder={placeholder}
      error={error}
      disabled={isDisabled}
      onChange={select}
      onBlur={commit}
    />
  )
}
