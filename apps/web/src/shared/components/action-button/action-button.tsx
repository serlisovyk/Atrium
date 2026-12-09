import { ICON_STROKE_WIDTH, Button, Tooltip } from '@atrium/ui'
import type { ActionButtonProps } from '../types'
import styles from './action-button.module.css'

export function ActionButton(props: ActionButtonProps) {
  const { icon: Icon, label, isDisabled, onClick } = props

  return (
    <Tooltip label={label}>
      <Button
        variant="ghost"
        className={styles.button}
        aria-label={label}
        disabled={isDisabled}
        onClick={onClick}
      >
        <Icon
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </Button>
    </Tooltip>
  )
}
