import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ToggleEvent,
} from 'react'
import { usePopoverPlacement } from '@ui/hooks'
import type { DateFieldProps, DateQuickAction } from '@ui/types'
import {
  CALENDAR_OPTIONS,
  CURSOR_DAY_SELECTOR,
  DAY_FORMAT,
  MONTH_FORMAT,
  OPENING_KEY,
  OPEN_STATE,
  SELECT_KEYS,
} from '../../constants'
import {
  addMonths,
  formatDate,
  getMonthGrid,
  getMovedDate,
  getQuickDate,
  getToday,
  getWeekdays,
  parseIsoDate,
} from '../../utils'

export function useDateField(props: DateFieldProps) {
  const { value, locale, onChange, onBlur, buttonRef: forwardButtonRef } = props

  const fieldId = useId()

  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const isFocusRequestedRef = useRef(false)

  const [isOpen, setIsOpen] = useState(false)
  const [cursor, setCursor] = useState('')

  const { start, stop } = usePopoverPlacement(CALENDAR_OPTIONS)

  const today = getToday()
  const selected = parseIsoDate(value) ? value : ''
  const activeDay = cursor || selected || today

  const weeks = getMonthGrid(activeDay)
  const weekdays = getWeekdays(locale)
  const monthTitle = formatDate(activeDay, locale, MONTH_FORMAT)
  const valueText = formatDate(selected, locale, DAY_FORMAT)

  useEffect(() => {
    if (!isOpen || !isFocusRequestedRef.current) return

    isFocusRequestedRef.current = false

    panelRef.current?.querySelector<HTMLElement>(CURSOR_DAY_SELECTOR)?.focus()
  }, [isOpen, activeDay])

  const close = () => {
    panelRef.current?.hidePopover()
    triggerRef.current?.focus()
  }

  const select = (day: string) => {
    onChange(day)
    close()
  }

  const toggleCalendar = () => {
    const trigger = triggerRef.current
    const panel = panelRef.current

    if (!trigger || !panel) return

    stop()
    setCursor(selected || today)
    isFocusRequestedRef.current = true

    if (!panel.togglePopover()) {
      isFocusRequestedRef.current = false

      return
    }

    start(trigger, panel)
  }

  const handleTriggerClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    toggleCalendar()
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const isOpeningKey = event.key === OPENING_KEY
    const isModified = event.ctrlKey || event.metaKey || event.shiftKey

    if (!isOpeningKey || isModified) return

    event.preventDefault()

    if (!isOpen) toggleCalendar()
  }

  const handleToggle = (event: ToggleEvent<HTMLDivElement>) => {
    const isNowOpen = event.newState === OPEN_STATE

    if (!isNowOpen) stop()

    setIsOpen(isNowOpen)
  }

  const handlePanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return

    event.preventDefault()
    close()
  }

  const handleGridKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    if (SELECT_KEYS.includes(event.key)) {
      event.preventDefault()
      select(activeDay)

      return
    }

    const movedDay = getMovedDate(activeDay, event.key)

    if (!movedDay) return

    event.preventDefault()
    isFocusRequestedRef.current = true
    setCursor(movedDay)
  }

  const handleMonthStep = (step: number) => {
    setCursor(addMonths(activeDay, step))
  }

  const handleQuickAction = (action: DateQuickAction) => {
    select(getQuickDate(action, today))
  }

  const handleClear = () => {
    select('')
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const nextFocus = event.relatedTarget

    if (nextFocus instanceof Node && rootRef.current?.contains(nextFocus)) return

    panelRef.current?.hidePopover()
    onBlur?.()
  }

  const setTriggerRef = (node: HTMLButtonElement | null) => {
    triggerRef.current = node
    forwardButtonRef?.(node)
  }

  return {
    fieldId,
    rootRef,
    panelRef,
    setTriggerRef,
    isOpen,
    activeDay,
    selected,
    today,
    weeks,
    weekdays,
    monthTitle,
    valueText,
    handleTriggerClick,
    handleTriggerKeyDown,
    handleToggle,
    handlePanelKeyDown,
    handleGridKeyDown,
    handleMonthStep,
    handleQuickAction,
    handleClear,
    handleBlur,
    select,
  }
}
