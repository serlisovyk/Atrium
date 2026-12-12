import type { PopoverChipProps } from '../../types'
import { VisuallyHidden } from '../visually-hidden'
import { usePopoverChip } from './hooks'
import styles from './popover-chip.module.css'

export function PopoverChip({
  label,
  valueText,
  hasError = false,
  children,
}: PopoverChipProps) {
  const {
    panelId,
    triggerRef,
    panelRef,
    isOpen,
    handleTriggerClick,
    handleToggle,
    handleKeyDown,
    handleChange,
  } = usePopoverChip()

  const hasValue = valueText !== undefined && valueText !== ''

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.chip}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={panelId}
        data-empty={!hasValue || undefined}
        data-invalid={hasError || undefined}
        popoverTarget={panelId}
        onClick={handleTriggerClick}
      >
        {hasValue && (
          <>
            <VisuallyHidden>{label}:</VisuallyHidden>{' '}
          </>
        )}
        <span className={styles.text}>{hasValue ? valueText : label}</span>
      </button>
      <div
        ref={panelRef}
        id={panelId}
        popover="auto"
        role="dialog"
        aria-label={label}
        tabIndex={-1}
        className={styles.panel}
        onToggle={handleToggle}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
      >
        {children}
      </div>
    </>
  )
}
