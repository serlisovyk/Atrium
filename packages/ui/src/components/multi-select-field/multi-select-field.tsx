import { Check, ChevronDown, X } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '../../constants'
import type { MultiSelectFieldProps } from '../../types'
import { joinIds } from '../text-field/utils'
import { useMultiSelectField } from './hooks'
import styles from './multi-select-field.module.css'

export function MultiSelectField(props: MultiSelectFieldProps) {
  const {
    label,
    value,
    createText,
    removeText,
    emptyText,
    limitText,
    placeholder,
    hint,
    error,
    disabled = false,
    isBusy = false,
    isAutoFocus = false,
    describedBy: externalDescribedBy,
  } = props

  const {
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
    setActiveIndex,
    handleInputClick,
    handleInputChange,
    handleKeyDown,
    handleBlur,
  } = useMultiSelectField(props)

  const inputId = `${fieldId}-input`
  const listId = `${fieldId}-list`
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`

  const describedBy = joinIds(externalDescribedBy, hint && hintId, error && errorId)

  return (
    <div ref={rootRef} className={styles.field} onBlur={handleBlur}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div ref={controlRef} className={styles.control} aria-busy={isBusy}>
        {chosenOptions.map(({ value: item, text, content }) => (
          <span key={item} className={styles.chip}>
            {content ?? <span className={styles.chipText}>{text}</span>}
            {!disabled && (
              <button
                type="button"
                className={styles.remove}
                aria-label={removeText(text)}
                onClick={() => remove(item)}
              >
                <X
                  className={styles.removeIcon}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </button>
            )}
          </span>
        ))}
        <input
          ref={setInputRef}
          id={inputId}
          className={styles.input}
          role="combobox"
          autoComplete="off"
          value={query}
          disabled={disabled}
          placeholder={value.length === 0 ? placeholder : undefined}
          aria-expanded={isListShown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            isListShown && rows.length > 0 ? optionId(activeIndex) : undefined
          }
          aria-busy={isBusy}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          data-autofocus={isAutoFocus || undefined}
          onClick={handleInputClick}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
        />
        <ChevronDown
          className={styles.arrow}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </div>
      <div ref={listRef} popover="manual" className={styles.list}>
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          aria-multiselectable="true"
          className={styles.options}
        >
          {rows.map((row, index) => {
            const isOption = row.kind === 'option'
            const isChosen = isOption && value.includes(row.option.value)
            const isLocked = isOption && !isChosen && isFull

            return (
              <li
                key={isOption ? row.option.value : 'create'}
                id={optionId(index)}
                role="option"
                aria-selected={isOption ? isChosen : undefined}
                aria-disabled={isLocked ? true : undefined}
                aria-label={isOption ? row.option.text : createText?.(row.text)}
                data-active={index === activeIndex}
                data-kind={row.kind}
                className={styles.option}
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => setActiveIndex(index)}
                onClick={() => (isOption ? toggle(row.option.value) : act(row))}
              >
                <span className={styles.optionText}>
                  {isOption
                    ? (row.option.content ?? row.option.text)
                    : createText?.(row.text)}
                </span>
                {isChosen && (
                  <Check
                    className={styles.check}
                    strokeWidth={ICON_STROKE_WIDTH}
                    aria-hidden="true"
                  />
                )}
              </li>
            )
          })}
        </ul>
        {rows.length === 0 && <p className={styles.note}>{emptyText}</p>}
        {isFull && limitText && <p className={styles.note}>{limitText}</p>}
      </div>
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
