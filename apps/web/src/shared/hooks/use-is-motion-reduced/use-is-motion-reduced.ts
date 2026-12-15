import { useSyncExternalStore } from 'react'
import { REDUCED_MOTION_QUERY } from '@shared/constants'
import { isMotionReduced } from '@shared/utils/is-motion-reduced'

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY)

  const observer = new MutationObserver(onChange)

  query.addEventListener('change', onChange)
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-motion'],
  })

  return () => {
    query.removeEventListener('change', onChange)
    observer.disconnect()
  }
}

export function useIsMotionReduced() {
  return useSyncExternalStore(subscribe, isMotionReduced)
}
