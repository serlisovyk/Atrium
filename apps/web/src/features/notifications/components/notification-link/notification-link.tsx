import { Link } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { getNotificationTarget } from '../../utils'
import type { NotificationLinkProps } from '../../types'

export function NotificationLink(props: NotificationLinkProps) {
  const { notification, className, onClick, children } = props

  const target = getNotificationTarget(notification)

  if (!target) {
    return (
      <button
        type="button"
        className={className}
        data-notification-row
        onClick={onClick}
      >
        {children}
      </button>
    )
  }

  switch (target.kind) {
    case 'task':
      return (
        <Link
          to={ROUTES.TASK}
          params={{
            slug: target.slug,
            key: target.key,
            number: String(target.number),
          }}
          className={className}
          data-notification-row
          onClick={onClick}
        >
          {children}
        </Link>
      )
    case 'project':
      return (
        <Link
          to={ROUTES.PROJECT}
          params={{ slug: target.slug, key: target.key }}
          className={className}
          data-notification-row
          onClick={onClick}
        >
          {children}
        </Link>
      )
    default:
      return (
        <Link
          to={ROUTES.WORKSPACE}
          params={{ slug: target.slug }}
          className={className}
          data-notification-row
          onClick={onClick}
        >
          {children}
        </Link>
      )
  }
}
