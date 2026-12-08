import { useTranslation } from 'react-i18next'
import { formatEstimate } from '../../utils'

export function useFormatEstimate() {
  const { t } = useTranslation()

  const units = { hours: t('tasks.units.hours'), minutes: t('tasks.units.minutes') }

  return (minutes: number) => formatEstimate(minutes, units)
}
