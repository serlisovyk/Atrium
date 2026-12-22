import { useLayoutEffect, useRef } from 'react'
import { observeHeaderFit } from '../../utils'

export function useHeaderFit() {
  const headerRef = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    if (!headerRef.current) return

    return observeHeaderFit(headerRef.current)
  }, [])

  return headerRef
}
