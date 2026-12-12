import { Button } from '@atrium/ui'
import { useStopTimer } from '../../hooks'
import type { TimerStopButtonProps } from '../../types'

export function TimerStopButton({ timer, label, className }: TimerStopButtonProps) {
  const { isPending, stop } = useStopTimer(timer)

  return (
    <Button className={className} disabled={isPending} onClick={stop}>
      {label}
    </Button>
  )
}
