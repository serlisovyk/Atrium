import { Check } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '@ui/constants'
import type { MenuItemRadioProps } from '@ui/types'
import styles from '../menu.module.css'

export function MenuItemRadio({
  isChecked,
  onSelect,
  children,
}: MenuItemRadioProps) {
  return (
    <button
      type="button"
      role="menuitemradio"
      aria-checked={isChecked}
      className={styles.item}
      onClick={onSelect}
    >
      {children}
      {isChecked && (
        <Check
          className={styles.check}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      )}
    </button>
  )
}
