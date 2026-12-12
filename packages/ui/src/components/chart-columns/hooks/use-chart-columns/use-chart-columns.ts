import { useRef, useState, type KeyboardEvent } from 'react'
import { getNextColumnIndex } from '../../utils'

export function useChartColumns(count: number) {
  const containerRef = useRef<HTMLDivElement>(null)

  const [activeIndex, setActiveIndex] = useState(0)

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>, index: number) => {
    const nextIndex = getNextColumnIndex(event.key, index, count)

    if (nextIndex === null) return

    event.preventDefault()
    setActiveIndex(nextIndex)

    const columns =
      containerRef.current?.querySelectorAll<HTMLElement>('[role="img"]')

    columns?.[nextIndex]?.focus()
  }

  return {
    containerRef,
    activeIndex: Math.min(activeIndex, Math.max(count - 1, 0)),
    handleKeyDown,
    handleFocus: setActiveIndex,
  }
}
