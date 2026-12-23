import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
} from 'react'
import { usePopoverPlacement } from '@ui/hooks'
import type { MultiSelectFieldProps, MultiSelectRow } from '@ui/types'
import { wrapIndex } from '@ui/utils/wrap-index'
import { LIST_OPTIONS } from '../../constants'
import { filterOptions } from '../../utils'

export function useMultiSelectField(props: MultiSelectFieldProps) {
  const {
    options,
    value,
    max,
    disabled = false,
    isBusy = false,
    onChange,
    onCreate,
    onBlur,
    inputRef: forwardInputRef,
  } = props

  const fieldId = useId()

  const rootRef = useRef<HTMLDivElement>(null)
  const controlRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [requestedIndex, setRequestedIndex] = useState(0)
  const [isCreating, setIsCreating] = useState(false)

  const { start, stop } = usePopoverPlacement(LIST_OPTIONS)

  const chosenOptions = value.flatMap((item) => {
    return options.filter((option) => option.value === item)
  })

  const text = query.trim()
  const isFull = max !== undefined && chosenOptions.length >= max
  const isListShown = isOpen && !disabled
  const isLocked = isBusy || isCreating

  const hasExactMatch = options.some((option) => {
    return option.text.toLowerCase() === text.toLowerCase()
  })

  const canCreate =
    onCreate !== undefined && text !== '' && !hasExactMatch && !isFull && !isCreating

  const rows: MultiSelectRow[] = [
    ...filterOptions(options, query).map((option) => {
      return { kind: 'option' as const, option }
    }),
    ...(canCreate ? [{ kind: 'create' as const, text }] : []),
  ]

  const activeIndex = Math.min(requestedIndex, rows.length - 1)

  const optionId = (index: number) => `${fieldId}-row-${index}`

  useEffect(() => {
    if (isOpen) delete listRef.current?.dataset.placement
  }, [isOpen])

  useEffect(() => {
    const list = listRef.current
    const control = controlRef.current

    if (!list || !control) return

    list.togglePopover(isListShown)

    if (isListShown) start(control, list)
    else stop()
  }, [isListShown, start, stop])

  useEffect(() => {
    if (!isListShown) return

    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' })
  }, [isListShown, activeIndex])

  const open = () => setIsOpen(true)

  const close = () => {
    setIsOpen(false)
    setQuery('')
  }

  const toggle = (item: string) => {
    if (isLocked) return

    const isChosen = value.includes(item)

    if (!isChosen && isFull) return

    const nextValue = isChosen
      ? value.filter((other) => other !== item)
      : [...value, item]

    onChange(nextValue)

    if (query !== '') {
      setQuery('')
      setRequestedIndex(0)
    }
  }

  const create = async (name: string) => {
    if (isLocked || !onCreate) return

    setIsCreating(true)

    try {
      await onCreate(name)
      setQuery('')
      setRequestedIndex(0)
    } finally {
      setIsCreating(false)
    }
  }

  const act = (row: MultiSelectRow | undefined) => {
    if (row?.kind === 'option') toggle(row.option.value)

    if (row?.kind === 'create') void create(row.text)
  }

  const remove = (item: string) => {
    toggle(item)
    inputRef.current?.focus()
  }

  const handleInputClick = () => {
    if (!disabled) open()
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value)
    setRequestedIndex(0)
    open()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (disabled) return

        if (isListShown) {
          const step = event.key === 'ArrowDown' ? 1 : -1

          setRequestedIndex(wrapIndex(activeIndex + step, rows.length))
        } else {
          setRequestedIndex(0)
          open()
        }

        break
      }
      case 'Enter':
        if (!isListShown) return

        act(rows[activeIndex])
        break
      case 'Escape':
        if (!isListShown) return

        close()
        break
      case 'Backspace': {
        const lastOption = chosenOptions.at(-1)

        if (query !== '' || !lastOption || disabled) return

        toggle(lastOption.value)

        return
      }
      default:
        return
    }

    event.preventDefault()
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const nextFocus = event.relatedTarget

    if (nextFocus instanceof Node && rootRef.current?.contains(nextFocus)) return

    close()
    onBlur?.()
  }

  const setInputRef = (node: HTMLInputElement | null) => {
    inputRef.current = node
    forwardInputRef?.(node)
  }

  return {
    fieldId,
    rootRef,
    controlRef,
    listRef,
    setInputRef,
    query,
    chosenOptions,
    rows,
    activeIndex,
    isListShown,
    isFull,
    optionId,
    toggle,
    act,
    remove,
    setActiveIndex: setRequestedIndex,
    handleInputClick,
    handleInputChange,
    handleKeyDown,
    handleBlur,
  }
}
