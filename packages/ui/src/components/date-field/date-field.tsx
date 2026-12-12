import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '../../constants'
import type { DateFieldProps } from '../../types'
import { Button } from '../button'
import { joinIds } from '../text-field/utils'
import styles from './date-field.module.css'
import { DateFieldGrid } from './date-field-grid'
import { DateFieldQuickActions } from './date-field-quick-actions'
import { useDateField } from './hooks'

export function DateField(props: DateFieldProps) {
  const {
    label,
    locale,
    labels,
    placeholder,
    hint,
    error,
    disabled = false,
    isAutoFocus = false,
    describedBy: externalDescribedBy,
    className,
  } = props

  const {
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
    handleToggle,
    handlePanelKeyDown,
    handleGridKeyDown,
    handleMonthStep,
    handleQuickAction,
    handleClear,
    handleBlur,
    select,
  } = useDateField(props)

  const buttonId = `${fieldId}-button`
  const labelId = `${fieldId}-label`
  const valueId = `${fieldId}-value`
  const panelId = `${fieldId}-panel`
  const titleId = `${fieldId}-title`
  const hintId = `${fieldId}-hint`
  const errorId = `${fieldId}-error`

  const fieldClassNames = [styles.field, className].filter(Boolean).join(' ')
  const describedBy = joinIds(externalDescribedBy, hint && hintId, error && errorId)

  return (
    <div ref={rootRef} className={fieldClassNames} onBlur={handleBlur}>
      <label id={labelId} htmlFor={buttonId} className={styles.label}>
        {label}
      </label>
      <button
        ref={setTriggerRef}
        id={buttonId}
        type="button"
        className={styles.trigger}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-labelledby={`${labelId} ${valueId}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        data-autofocus={isAutoFocus || undefined}
        popoverTarget={panelId}
        onClick={handleTriggerClick}
      >
        <span
          id={valueId}
          className={styles.value}
          data-empty={!selected || undefined}
        >
          {selected ? valueText : placeholder}
        </span>
        <CalendarDays
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </button>
      <div
        ref={panelRef}
        id={panelId}
        popover="auto"
        role="dialog"
        tabIndex={-1}
        aria-label={label}
        className={styles.panel}
        onToggle={handleToggle}
        onKeyDown={handlePanelKeyDown}
      >
        <div className={styles.header}>
          <Button
            variant="ghost"
            className={styles.step}
            aria-label={labels.previousMonth}
            onClick={() => handleMonthStep(-1)}
          >
            <ChevronLeft
              className={styles.stepIcon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
          </Button>
          <p id={titleId} aria-live="polite" className={styles.title}>
            {monthTitle}
          </p>
          <Button
            variant="ghost"
            className={styles.step}
            aria-label={labels.nextMonth}
            onClick={() => handleMonthStep(1)}
          >
            <ChevronRight
              className={styles.stepIcon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
          </Button>
        </div>
        <DateFieldGrid
          titleId={titleId}
          locale={locale}
          weeks={weeks}
          weekdays={weekdays}
          activeDay={activeDay}
          selected={selected}
          today={today}
          onSelect={select}
          onKeyDown={handleGridKeyDown}
        />
        <DateFieldQuickActions
          labels={labels}
          onAction={handleQuickAction}
          onClear={handleClear}
        />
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
