import type { TaskFeedEntryProps } from '../../types'
import { TaskComment } from '../task-comment'
import { TaskFeedEventRow } from '../task-feed-event-row'

export function TaskFeedEntry(props: TaskFeedEntryProps) {
  const { item, isHighlighted, task, projectKey, isArchived } = props

  if (item.kind === 'event') return <TaskFeedEventRow event={item} />

  return (
    <TaskComment
      comment={item}
      isHighlighted={isHighlighted}
      task={task}
      projectKey={projectKey}
      isArchived={isArchived}
    />
  )
}
