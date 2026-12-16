import { useTranslation } from 'react-i18next'
import { SINGLE_EVENT_COUNT } from '../../constants'
import type { NotificationTextSource } from '../../types'
import {
  getNotificationCount,
  isCollapsibleNotificationType,
  isNotificationTextType,
} from '../../utils'

export function useNotificationText() {
  const { t } = useTranslation()

  const getNotificationText = (notification: NotificationTextSource) => {
    const { type, workspace, project, task, data } = notification

    const missing = t('notifications.missing')

    const taskText = task
      ? `${task.projectKey}-${task.number} ${task.title}`
      : missing

    const params = {
      task: taskText,
      project: project?.name ?? missing,
      workspace: workspace?.name ?? missing,
    }

    const count = getNotificationCount(data)

    if (count > SINGLE_EVENT_COUNT && isCollapsibleNotificationType(type)) {
      return t(`notifications.collapsed.${type}`, { ...params, count })
    }

    if (!isNotificationTextType(type)) return t('notifications.types.unknown')

    return t(`notifications.types.${type}`, params)
  }

  return { getNotificationText }
}
