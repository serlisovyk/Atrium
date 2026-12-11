import { useEffect } from 'react'
import { reloadOnce } from '../../utils/reload-once'

export function useReloadOnPreloadError() {
  useEffect(() => {
    const reload = (event: Event) => {
      if (reloadOnce()) event.preventDefault()
    }

    window.addEventListener('vite:preloadError', reload)

    return () => {
      window.removeEventListener('vite:preloadError', reload)
    }
  }, [])
}
