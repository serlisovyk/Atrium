import { useState, useSyncExternalStore } from 'react'

export function useMediaQuery(query: string) {
  const [mediaQuery] = useState(() => window.matchMedia(query))

  const subscribe = (onChange: () => void) => {
    mediaQuery.addEventListener('change', onChange)

    return () => mediaQuery.removeEventListener('change', onChange)
  }

  return useSyncExternalStore(subscribe, () => mediaQuery.matches)
}
