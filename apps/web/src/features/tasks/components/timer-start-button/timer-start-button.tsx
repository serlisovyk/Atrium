import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useStartTimer } from '../../hooks'
import type { TimerStartButtonProps } from '../../types'

export function TimerStartButton(props: TimerStartButtonProps) {
  const { t } = useTranslation()

  const { isPending, start } = useStartTimer(props)

  return (
    <Button disabled={isPending} onClick={start}>
      {t('tasks.timer.start')}
    </Button>
  )
}
