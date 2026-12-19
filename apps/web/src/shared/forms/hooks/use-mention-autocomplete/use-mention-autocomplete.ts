import { use, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { formatMention } from '@atrium/shared'
import { usePopoverPlacement } from '@atrium/ui'
import { MentionSourceContext, type MentionCandidate } from '@shared/mentions'
import {
  MENTION_ACTIVE_SELECTOR,
  MENTION_TRIGGER_KEYS,
  NO_MENTION_CANDIDATES,
} from '../../constants'
import type { MentionTrigger, UseMentionAutocompleteProps } from '../../types'
import { findMentionTrigger } from '../../utils'

export function useMentionAutocomplete({
  textareaRef,
}: UseMentionAutocompleteProps) {
  const source = use(MentionSourceContext)

  const listId = useId()

  const listRef = useRef<HTMLUListElement>(null)

  const [trigger, setTrigger] = useState<MentionTrigger | null>(null)
  const [dismissed, setDismissed] = useState<MentionTrigger | null>(null)
  const [requestedIndex, setRequestedIndex] = useState(0)

  const { start, stop } = usePopoverPlacement()

  const isDismissed =
    trigger !== null &&
    dismissed?.start === trigger.start &&
    dismissed.query === trigger.query

  const candidates = source?.candidates ?? NO_MENTION_CANDIDATES

  const isOpen = trigger !== null && !isDismissed && candidates.length > 0

  const activeIndex = Math.min(requestedIndex, candidates.length - 1)

  const optionId = (index: number) => `${listId}-option-${index}`

  useEffect(() => {
    const list = listRef.current
    const textarea = textareaRef.current

    if (!isOpen || !list || !textarea) return

    list.style.width = `${textarea.offsetWidth}px`
    list.showPopover()
    start(textarea, list)

    return stop
  }, [isOpen, start, stop, textareaRef])

  useEffect(() => {
    if (!isOpen) return

    listRef.current
      ?.querySelector(MENTION_ACTIVE_SELECTOR)
      ?.scrollIntoView({ block: 'nearest' })
  }, [isOpen, activeIndex])

  const sync = (textarea: HTMLTextAreaElement) => {
    const next = findMentionTrigger(textarea.value, textarea.selectionStart)

    if (next?.query !== trigger?.query) setRequestedIndex(0)

    const isNextDismissed =
      next !== null &&
      dismissed?.start === next.start &&
      dismissed.query === next.query

    setTrigger(next)
    source?.search(next && !isNextDismissed ? next.query : null)
  }

  const close = () => {
    setTrigger(null)
    source?.search(null)
  }

  const loadMore = () => {
    if (source?.hasMore) source.loadMore()
  }

  const choose = (candidate: MentionCandidate) => {
    const textarea = textareaRef.current

    if (!textarea || !trigger) return

    const { userId, name } = candidate

    textarea.setRangeText(
      `${formatMention(userId, name)} `,
      trigger.start,
      textarea.selectionStart,
      'end',
    )
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
    textarea.focus()

    close()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isOpen) return

    const { key } = event

    if (key === 'ArrowDown' || key === 'ArrowUp') {
      const step = key === 'ArrowDown' ? 1 : -1

      setRequestedIndex((activeIndex + step + candidates.length) % candidates.length)
    } else if (MENTION_TRIGGER_KEYS.includes(key)) {
      const isPlain = !(
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )

      const candidate = candidates[activeIndex]

      if (!isPlain || !candidate) return

      choose(candidate)
    } else if (key === 'Escape') {
      setDismissed(trigger)
      source?.search(null)
      event.stopPropagation()
    } else {
      return
    }

    event.preventDefault()
  }

  return {
    isEnabled: source !== null,
    isOpen,
    listId,
    listRef,
    candidates,
    activeIndex,
    optionId,
    sync,
    close,
    choose,
    setActiveIndex: setRequestedIndex,
    loadMore,
    handleKeyDown,
  }
}
