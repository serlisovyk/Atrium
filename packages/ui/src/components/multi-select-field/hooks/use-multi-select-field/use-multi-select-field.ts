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
  } = props

  const fieldId = useId()

  const rootRef = useRef<HTMLDivElement>(null)
  const controlRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isCreating, setIsCreating] = useState(false)

  const { start, stop } = usePopoverPlacement(LIST_OPTIONS)

  const chosen = value.flatMap((item) => {
    return options.filter((option) => option.value === item)
  })

  const text = query.trim()
  const isFull = max !== undefined && chosen.length >= max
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

  const active = Math.min(activeIndex, rows.length - 1)

  const optionId = (index: number) => `${fieldId}-row-${index}`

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
  }, [isListShown, active])

  const open = () => setIsOpen(true)

  const close = () => {
    setIsOpen(false)
    setQuery('')
  }

  const toggle = (item: string) => {
    if (isLocked) return

    const isChosen = value.includes(item)

    if (!isChosen && isFull) return

    onChange(isChosen ? value.filter((other) => other !== item) : [...value, item])

    if (query !== '') {
      setQuery('')
      setActiveIndex(0)
    }
  }

  const create = async (name: string) => {
    if (isLocked || !onCreate) return

    setIsCreating(true)

    try {
      await onCreate(name)
      setQuery('')
      setActiveIndex(0)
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
    setActiveIndex(0)
    open()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (disabled) return

        if (isListShown) {
          const step = event.key === 'ArrowDown' ? 1 : -1

          setActiveIndex(wrapIndex(active + step, rows.length))
        } else {
          setActiveIndex(0)
          open()
        }

        break
      }
      case 'Enter':
        if (!isListShown) return

        act(rows[active])
        break
      case 'Escape':
        if (!isListShown) return

        close()
        break
      case 'Backspace': {
        const last = chosen.at(-1)

        if (query !== '' || !last || disabled) return

        toggle(last.value)

        return
      }
      default:
        return
    }

    event.preventDefault()
  }

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget

    if (next instanceof Node && rootRef.current?.contains(next)) return

    close()
  }

  return {
    fieldId,
    rootRef,
    controlRef,
    listRef,
    inputRef,
    query,
    chosen,
    rows,
    active,
    isListShown,
    isFull,
    optionId,
    toggle,
    act,
    remove,
    setActiveIndex,
    handleInputClick,
    handleInputChange,
    handleKeyDown,
    handleBlur,
  }
}
