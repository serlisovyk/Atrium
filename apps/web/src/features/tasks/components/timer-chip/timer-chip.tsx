import { useTimerChip } from '../../hooks'
import { TimerChipContent } from '../timer-chip-content'

export function TimerChip() {
  const { timer } = useTimerChip()

  if (!timer) return

  return <TimerChipContent timer={timer} />
}
