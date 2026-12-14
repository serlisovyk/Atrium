import { useTranslation } from 'react-i18next'
import type { TaskFeedLinkedTaskProps } from '../../types'
import { parseTaskKey } from '../../utils'
import { TaskLink } from '../task-link'

export function TaskFeedLinkedTask({ task }: TaskFeedLinkedTaskProps) {
  const { t } = useTranslation()

  if (task === null) return <span>{t('tasks.feed.hiddenTask')}</span>

  const { projectKey, number } = parseTaskKey(task.key)

  return (
    <TaskLink projectKey={projectKey} number={number} isReplace>
      {task.key} {task.title}
    </TaskLink>
  )
}
