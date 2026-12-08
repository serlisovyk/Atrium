import { useTranslation } from 'react-i18next'
import type { EstimateUnits } from '../../types'

export function useEstimateUnits(): EstimateUnits {
  const { t } = useTranslation()

  return { hours: t('tasks.units.hours'), minutes: t('tasks.units.minutes') }
}
