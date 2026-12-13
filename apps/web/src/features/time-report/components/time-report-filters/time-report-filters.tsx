import { useTranslation } from 'react-i18next'
import { SPRINT_STATE } from '@atrium/shared'
import { DateField, SelectField } from '@atrium/ui'
import { useDateFieldLabels } from '@shared/forms'
import { SPRINT_NONE } from '../../constants'
import type { TimeReportFiltersProps } from '../../types'
import styles from './time-report-filters.module.css'

export function TimeReportFilters(props: TimeReportFiltersProps) {
  const { sprints, sprintValue, days, onSprintChange, onDayChange } = props

  const { t } = useTranslation()

  const { locale, labels, placeholder } = useDateFieldLabels()

  const hasSprints = sprints.length > 0

  const noSprintOption = {
    value: SPRINT_NONE,
    label: t('timeReport.filters.noSprint'),
  }

  const sprintOptions = sprints.map(({ id, name, state }) => {
    const isActive = state === SPRINT_STATE.ACTIVE

    const labelKey = isActive
      ? 'timeReport.filters.activeSprint'
      : 'timeReport.filters.completedSprint'

    return { value: id, label: t(labelKey, { name }) }
  })

  return (
    <div className={styles.filters}>
      {hasSprints && (
        <SelectField
          label={t('timeReport.filters.sprint')}
          options={[noSprintOption, ...sprintOptions]}
          value={sprintValue}
          className={styles.field}
          onChange={(event) => onSprintChange(event.target.value)}
        />
      )}
      <DateField
        label={t('timeReport.filters.from')}
        value={days.from}
        locale={locale}
        labels={labels}
        placeholder={placeholder}
        className={styles.field}
        onChange={(value) => onDayChange({ field: 'from', value })}
      />
      <DateField
        label={t('timeReport.filters.to')}
        value={days.to}
        locale={locale}
        labels={labels}
        placeholder={placeholder}
        className={styles.field}
        onChange={(value) => onDayChange({ field: 'to', value })}
      />
    </div>
  )
}
