import { useEffect, useRef, useState } from 'react'

export function useElementWidth(fallbackWidth: number) {
  const ref = useRef<HTMLElement>(null)

  const [width, setWidth] = useState(fallbackWidth)

  useEffect(() => {
    const element = ref.current

    if (!element || typeof ResizeObserver === 'undefined') return

    const measure = () => {
      const measured = element.clientWidth

      if (measured > 0) setWidth(measured)
    }

    measure()

    const observer = new ResizeObserver(measure)

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return { ref, width }
}
