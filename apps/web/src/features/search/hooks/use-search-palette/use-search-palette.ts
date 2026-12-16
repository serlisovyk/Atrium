import { useId, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { useSessionQuery } from '@features/auth'
import { readRecentTasks } from '@shared/recent-tasks'
import { SEARCH_DELAY_MS } from '../../constants'
import { useSearchQuery } from '../../queries'
import type { SearchItem } from '../../types'
import { getSearchView } from '../../utils'
import { useDebouncedValue } from '../use-debounced-value'
import { useOpenSearchItem } from '../use-open-search-item'

export function useSearchPalette(slug: string, onClose: () => void) {
  const listId = useId()

  const { user } = useSessionQuery()

  const openItem = useOpenSearchItem(slug)

  const [text, setText] = useState('')
  const [activeId, setActiveId] = useState<string>()
  const [recentTasks] = useState(() => readRecentTasks(user?.id ?? ''))

  const searchTerm = text.trim()

  const debouncedTerm = useDebouncedValue(searchTerm, SEARCH_DELAY_MS)

  const { response, isError, refetch } = useSearchQuery(slug, debouncedTerm)

  const { state, groups } = getSearchView({
    slug,
    searchTerm,
    response,
    isError,
    recentTasks,
  })

  const items = groups.flatMap((group) => group.items)

  const activeIndex = Math.max(
    0,
    items.findIndex(({ id }) => id === activeId),
  )

  const activeItem = items[activeIndex]

  const moveActive = (step: number) => {
    const next = items[(activeIndex + step + items.length) % items.length]

    if (next) setActiveId(next.id)
  }

  const select = (item: SearchItem | undefined) => {
    if (!item) return

    openItem(item)
    onClose()
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setText(event.target.value)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      moveActive(1)
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      moveActive(-1)
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      select(activeItem)
    }
  }

  const retry = () => {
    void refetch()
  }

  return {
    listId,
    text,
    searchTerm,
    state,
    groups,
    activeId: activeItem?.id,
    select,
    setActiveId,
    retry,
    handleChange,
    handleKeyDown,
  }
}
