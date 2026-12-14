import { useTranslation } from 'react-i18next'
import { SegmentedSwitch } from '@atrium/ui'
import { ANALYTICS_PERIODS } from '../../constants'
import type { AnalyticsPeriodSwitchProps } from '../../types'
import styles from './analytics-period-switch.module.css'

export function AnalyticsPeriodSwitch({
  weeks,
  onChange,
}: AnalyticsPeriodSwitchProps) {
  const { t } = useTranslation()

  const options = ANALYTICS_PERIODS.map((period) => ({
    value: String(period),
    label: t('analytics.period.option', { count: period }),
  }))

  return (
    <div className={styles.switch}>
      <SegmentedSwitch
        label={t('analytics.period.label')}
        options={options}
        value={String(weeks)}
        onChange={onChange}
      />
    </div>
  )
}
