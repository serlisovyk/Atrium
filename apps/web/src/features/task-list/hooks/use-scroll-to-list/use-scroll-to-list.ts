import { useEffect, useRef } from 'react'
import { REDUCED_MOTION_QUERY } from '@features/preferences'

export function useScrollToList(page: number, isSettled: boolean) {
  const listRef = useRef<HTMLDivElement>(null)
  const isWaiting = useRef(false)

  const scrollWhenSettled = () => {
    const list = listRef.current

    isWaiting.current = list !== null && list.getBoundingClientRect().top < 0
  }

  useEffect(() => {
    const list = listRef.current

    if (!isWaiting.current || !isSettled || !list) return

    isWaiting.current = false

    const isReduced = window.matchMedia(REDUCED_MOTION_QUERY).matches

    list.scrollIntoView({
      block: 'start',
      behavior: isReduced ? 'auto' : 'smooth',
    })
  }, [page, isSettled])

  return { listRef, scrollWhenSettled }
}
