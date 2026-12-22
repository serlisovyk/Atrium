import type { TooltipProps } from '../../types'
import { useTooltip } from './hooks'
import styles from './tooltip.module.css'

export function Tooltip({
  label,
  hint,
  isDisabled = false,
  placement = 'right',
  children,
}: TooltipProps) {
  const {
    tooltipId,
    anchorRef,
    tooltipRef,
    handleShow,
    handleFocus,
    handleHide,
    handleKeyDown,
  } = useTooltip(isDisabled, placement)

  return (
    <>
      <span
        ref={anchorRef}
        className={styles.anchor}
        onMouseEnter={handleShow}
        onMouseLeave={handleHide}
        onFocus={handleFocus}
        onBlur={handleHide}
        onKeyDown={handleKeyDown}
      >
        {children}
      </span>
      {!isDisabled && (
        <span
          ref={tooltipRef}
          id={tooltipId}
          popover="manual"
          role="tooltip"
          className={styles.tooltip}
        >
          {label}
          {hint && <span className={styles.hint}>{hint}</span>}
        </span>
      )}
    </>
  )
}
