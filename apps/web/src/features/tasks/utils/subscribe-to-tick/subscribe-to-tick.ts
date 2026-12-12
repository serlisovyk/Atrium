import { TICK_INTERVAL } from '../../constants'

export function subscribeToTick(onTick: () => void) {
  const interval = setInterval(onTick, TICK_INTERVAL)

  return () => clearInterval(interval)
}
