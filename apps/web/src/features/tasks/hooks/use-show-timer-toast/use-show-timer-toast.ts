import { useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { TimeEntry, Timer } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { useShowToast } from '@shared/toast'
import { formatEstimate } from '../../utils'
import { useEstimateUnits } from '../use-estimate-units'

export function useShowTimerToast() {
  const { t } = useTranslation()

  const router = useRouter()

  const units = useEstimateUnits()

  const showToast = useShowToast()

  return (entry: TimeEntry | null, stopped: Timer['task'] | undefined) => {
    if (entry === null) {
      showToast(t('tasks.timer.tooShort'))

      return
    }

    const time = formatEstimate(entry.minutes, units)

    if (stopped === undefined) {
      showToast(t('tasks.timer.savedWithoutTask', { time }))

      return
    }

    const { workspaceSlug: slug, projectKey: key, number } = stopped

    const { href } = router.buildLocation({
      to: ROUTES.TASK,
      params: { slug, key, number: String(number) },
    })

    showToast(t('tasks.timer.saved', { time, key: `${key}-${number}` }), {
      label: t('tasks.timer.open'),
      href,
    })
  }
}
