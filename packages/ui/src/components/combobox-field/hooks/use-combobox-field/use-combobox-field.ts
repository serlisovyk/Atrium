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
import type { ComboboxFieldOption, ComboboxFieldProps } from '@ui/types'
import { wrapIndex } from '@ui/utils/wrap-index'
import {
  ACTIVE_OPTION_SELECTOR,
  LIST_OPTIONS,
  NO_ACTIVE_INDEX,
} from '../../constants'
import { filterOptions } from '../../utils'

export function useComboboxField(props: ComboboxFieldProps) {
  const {
    options,
    value,
    disabled = false,
    onChange,
    onChoose,
    onKeyDown,
    onBlur,
  } = props

  const fieldId = useId()

  const rootRef = useRef<HTMLDivElement>(null)
  const controlRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const [isOpen, setIsOpen] = useState(false)
  const [isFiltering, setIsFiltering] = useState(false)
  const [requestedIndex, setRequestedIndex] = useState(NO_ACTIVE_INDEX)

  const { start, stop } = usePopoverPlacement(LIST_OPTIONS)

  const visibleOptions = filterOptions(options, isFiltering ? value : '')

  const activeIndex = Math.min(requestedIndex, visibleOptions.length - 1)
  const isListShown = isOpen && !disabled && visibleOptions.length > 0

  const optionId = (index: number) => `${fieldId}-option-${index}`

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
      ?.querySelector(ACTIVE_OPTION_SELECTOR)
      ?.scrollIntoView({ block: 'nearest' })
  }, [isListShown, activeIndex])

  const open = () => {
    if (disabled) return

    setIsOpen(true)
  }

  const close = () => {
    setIsOpen(false)
    setIsFiltering(false)
    setRequestedIndex(NO_ACTIVE_INDEX)
  }

  const choose = (option: ComboboxFieldOption) => {
    onChange(option.label)
    onChoose?.(option)
    close()
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value)
    setIsFiltering(true)
    setRequestedIndex(NO_ACTIVE_INDEX)
    open()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (disabled) return

        if (isListShown) {
          const step = event.key === 'ArrowDown' ? 1 : -1

          setRequestedIndex(wrapIndex(activeIndex + step, visibleOptions.length))
        } else {
          setRequestedIndex(0)
          open()
        }

        break
      }
      case 'Enter': {
        if (!isListShown) {
          onKeyDown?.(event)

          return
        }

        const activeOption = visibleOptions[activeIndex]

        if (!activeOption) {
          close()
          onKeyDown?.(event)

          return
        }

        choose(activeOption)
        break
      }
      case 'Escape':
        if (!isListShown) {
          onKeyDown?.(event)

          return
        }

        close()
        break
      default:
        onKeyDown?.(event)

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

  return {
    fieldId,
    rootRef,
    controlRef,
    listRef,
    visibleOptions,
    activeIndex,
    isListShown,
    optionId,
    choose,
    setActiveIndex: setRequestedIndex,
    handleOpen: open,
    handleInputChange,
    handleKeyDown,
    handleBlur,
  }
}
