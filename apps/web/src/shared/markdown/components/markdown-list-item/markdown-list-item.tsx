import { TASK_ITEM_CLASS } from '../../constants'
import { TaskItemContext } from '../../contexts'
import type { MarkdownListItemProps } from '../../types'
import { getTaskItemLabel } from '../../utils'
import styles from './markdown-list-item.module.css'

export function MarkdownListItem({
  node,
  className,
  children,
}: MarkdownListItemProps) {
  const offset = node?.position?.start.offset

  if (!node || offset === undefined || !className?.includes(TASK_ITEM_CLASS)) {
    return <li>{children}</li>
  }

  return (
    <li className={styles.taskItem}>
      <TaskItemContext value={{ offset, label: getTaskItemLabel(node) }}>
        {children}
      </TaskItemContext>
    </li>
  )
}
