import { Bell } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import { useNotificationBell } from '../../hooks'
import { NotificationBadge } from '../notification-badge'
import { NotificationsPanel } from '../notifications-panel'
import styles from './notification-bell.module.css'

export function NotificationBell() {
  const { t } = useTranslation()

  const {
    panelId,
    triggerRef,
    panelRef,
    isOpen,
    unreadCount,
    label,
    handleTriggerClick,
    handleToggle,
    handleKeyDown,
    handlePanelClick,
  } = useNotificationBell()

  return (
    <>
      <Button
        ref={triggerRef}
        variant="ghost"
        className={styles.trigger}
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={panelId}
        popoverTarget={panelId}
        onClick={handleTriggerClick}
      >
        <Bell
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        <NotificationBadge count={unreadCount} />
      </Button>
      <div
        ref={panelRef}
        id={panelId}
        popover="auto"
        role="region"
        aria-label={t('notifications.title')}
        tabIndex={-1}
        className={styles.panel}
        onToggle={handleToggle}
        onKeyDown={handleKeyDown}
        onClick={handlePanelClick}
      >
        {isOpen && <NotificationsPanel unreadCount={unreadCount} />}
      </div>
    </>
  )
}
