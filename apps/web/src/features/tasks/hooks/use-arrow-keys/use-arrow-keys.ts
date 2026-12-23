import { useEffect, useEffectEvent } from 'react'

export function useArrowKeys(onStep: (step: number) => void) {
  const step = useEffectEvent(onStep)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') step(-1)
      if (event.key === 'ArrowRight') step(1)
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])
}
