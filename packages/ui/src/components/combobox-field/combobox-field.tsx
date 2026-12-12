import { ChevronDown } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '../../constants'
import type { ComboboxFieldProps } from '../../types'
import { joinIds } from '../text-field/utils'
import styles from './combobox-field.module.css'
import { useComboboxField } from './hooks'

export function ComboboxField(props: ComboboxFieldProps) {
  const {
    label,
    value,
    placeholder,
    hint,
    error,
    disabled = false,
    isAutoFocus = false,
    inputRef,
    describedBy: externalDescribedBy,
    className,
  } = props

  const {
    fieldId,
    rootRef,
    controlRef,
    listRef,
    visibleOptions,
    activeIndex,
    isListShown,
    optionId,
    choose,
    setActiveIndex,
    handleOpen,
    handleInputChange,
    handleKeyDown,
    handleBlur,
  } = useComboboxField(props)

  const inputId = `${fieldId}-input`
  const listId = `${fieldId}-list`
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`

  const fieldClassNames = [styles.field, className].filter(Boolean).join(' ')
  const describedBy = joinIds(externalDescribedBy, hint && hintId, error && errorId)

  return (
    <div ref={rootRef} className={fieldClassNames} onBlur={handleBlur}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div ref={controlRef} className={styles.control}>
        <input
          ref={inputRef}
          id={inputId}
          className={styles.input}
          role="combobox"
          autoComplete="off"
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          aria-expanded={isListShown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            isListShown && activeIndex >= 0 ? optionId(activeIndex) : undefined
          }
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          data-autofocus={isAutoFocus || undefined}
          onFocus={handleOpen}
          onClick={handleOpen}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
        />
        <ChevronDown
          className={styles.arrow}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </div>
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        popover="manual"
        aria-label={label}
        className={styles.list}
      >
        {visibleOptions.map(({ value: key, label: optionLabel }, index) => (
          <li
            key={key}
            id={optionId(index)}
            role="option"
            aria-selected={optionLabel === value}
            data-active={index === activeIndex}
            className={styles.option}
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={() => setActiveIndex(index)}
            onClick={() => choose(optionLabel)}
          >
            {optionLabel}
          </li>
        ))}
      </ul>
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  )
}
