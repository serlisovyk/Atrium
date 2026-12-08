import { ICON_STROKE_WIDTH, Button, Tooltip } from '@atrium/ui'
import type { StatusActionButtonProps } from '../../types'
import styles from './status-action-button.module.css'

export function StatusActionButton(props: StatusActionButtonProps) {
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
