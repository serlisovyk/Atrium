import { useId, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useSessionQuery } from '@features/auth'
import { useCommands, useCommandTargets, type Command } from '@features/commands'
import { readCommandUsage } from '@shared/command-usage'
import { readRecentTasks } from '@shared/recent-tasks'
import { SEARCH_DELAY_MS } from '../../constants'
import { useSearchQuery } from '../../queries'
import type { SearchItem } from '../../types'
import {
  getSearchView,
  getShownCommands,
  getStepView,
  parsePaletteText,
} from '../../utils'
import { useDebouncedValue } from '../use-debounced-value'
import { useOpenSearchItem } from '../use-open-search-item'

export function useSearchPalette(slug: string, onClose: () => void) {
  const listId = useId()

  const { t } = useTranslation()

  const { user } = useSessionQuery()

  const commands = useCommands()
  const openItem = useOpenSearchItem(slug)

  const [text, setText] = useState('')
  const [step, setStep] = useState<Command>()
  const [activeId, setActiveId] = useState<string>()
  const [recentTasks] = useState(() => readRecentTasks(user?.id ?? ''))
  const [usage] = useState(() => readCommandUsage(user?.id ?? ''))

  const { isCommandsOnly, term } = parsePaletteText(text)

  const queryTerm = isCommandsOnly || step ? '' : term

  const debouncedTerm = useDebouncedValue(queryTerm, SEARCH_DELAY_MS)

  const { response, isError, refetch } = useSearchQuery(slug, debouncedTerm)
  const { targets, isPending } = useCommandTargets(slug, step?.targetKind)

  const shownCommands = getShownCommands({
    commands,
    usage,
    translate: (key) => t(key),
    term,
    isCommandsOnly,
  })

  const { state, groups } = step
    ? getStepView({ targets, term, isPending })
    : getSearchView({
        slug,
        searchTerm: queryTerm,
        response,
        isError,
        recentTasks,
        commands: shownCommands,
        isCommandsOnly,
      })

  const items = groups.flatMap((group) => group.items)

  const activeIndex = Math.max(
    0,
    items.findIndex(({ id }) => id === activeId),
  )

  const activeItem = items[activeIndex]

  const moveActive = (change: number) => {
    const next = items[(activeIndex + change + items.length) % items.length]

    if (next) setActiveId(next.id)
  }

  const enterStep = (command: Command) => {
    setStep(command)
    setText('')
    setActiveId(undefined)
  }

  const leaveStep = () => {
    setStep(undefined)
    setActiveId(undefined)
  }

  const select = (item: SearchItem | undefined) => {
    if (!item) return

    if (item.kind === 'command') {
      const { command } = item

      if (command.targetKind) {
        enterStep(command)

        return
      }

      command.run()
    } else if (item.kind === 'target') {
      step?.run(item.target.id)
    } else {
      openItem(item)
    }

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

    if (event.key === 'Backspace' && step && text === '') {
      event.preventDefault()
      leaveStep()
    }
  }

  const retry = () => {
    void refetch()
  }

  return {
    listId,
    text,
    searchTerm: term,
    step,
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
