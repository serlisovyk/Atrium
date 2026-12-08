import { useEffect, useEffectEvent } from 'react'

export function useAutoClose(
  duration: number,
  isOpen: boolean,
  onClose: () => void,
) {
  const close = useEffectEvent(onClose)

  useEffect(() => {
    if (!isOpen) return

    const timerId = setTimeout(close, duration)

    return () => clearTimeout(timerId)
  }, [duration, isOpen])
}
