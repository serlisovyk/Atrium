import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskLinkListProps } from '../../types'
import { TaskLinkItem } from '../task-link-item'
import styles from './task-link-list.module.css'

export function TaskLinkList({
  group,
  items,
  canRemove,
  onRemove,
}: TaskLinkListProps) {
  const { t } = useTranslation()

  const headingId = useId()

  return (
    <div className={styles.group}>
      <h4 id={headingId} className={styles.title}>
        {t(`tasks.options.linkGroup.${group}`)}
      </h4>
      <ul aria-labelledby={headingId} className={styles.list}>
        {items.map((item) => (
          <TaskLinkItem
            key={item.id}
            item={item}
            canRemove={canRemove}
            onRemove={onRemove}
          />
        ))}
      </ul>
    </div>
  )
}
