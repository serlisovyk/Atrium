import { useEffect, useEffectEvent } from 'react'

export function useAutoClose(duration: number, onClose: () => void) {
  const close = useEffectEvent(onClose)

  useEffect(() => {
    const timerId = setTimeout(close, duration)

    return () => clearTimeout(timerId)
  }, [duration])
}
