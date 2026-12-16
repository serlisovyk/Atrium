import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { getNotificationIcon } from '../../utils'
import type { NotificationIconProps } from '../../types'
import styles from './notification-icon.module.css'

export function NotificationIcon({ type }: NotificationIconProps) {
  const { icon: Icon } = getNotificationIcon(type)

  return (
    <span className={styles.circle}>
      <Icon aria-hidden="true" strokeWidth={ICON_STROKE_WIDTH} />
    </span>
  )
}
