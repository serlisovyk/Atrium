import { useEffect, useRef } from 'react'
import { isMotionReduced } from '@shared/utils/is-motion-reduced'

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

    const isReduced = isMotionReduced()

    list.scrollIntoView({
      block: 'start',
      behavior: isReduced ? 'auto' : 'smooth',
    })
  }, [page, isSettled])

  return { listRef, scrollWhenSettled }
}
