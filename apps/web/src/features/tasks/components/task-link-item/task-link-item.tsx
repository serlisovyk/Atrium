import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CLOSED_STATUS_CATEGORIES } from '@atrium/shared'
import { Badge, Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { TaskLinkItemProps } from '../../types'
import { parseTaskKey } from '../../utils'
import { TaskLink } from '../task-link'
import styles from './task-link-item.module.css'

const CLOSED_CATEGORIES: readonly string[] = CLOSED_STATUS_CATEGORIES

export function TaskLinkItem({ item, canRemove, onRemove }: TaskLinkItemProps) {
  const { id, key, title, statusCategory } = item

  const { t } = useTranslation()

  const { projectKey, number } = parseTaskKey(key)

  const isClosed = CLOSED_CATEGORIES.includes(statusCategory)

  return (
    <li className={styles.item} data-closed={isClosed}>
      <Badge>{key}</Badge>
      <TaskLink
        projectKey={projectKey}
        number={number}
        isReplace
        className={styles.title}
      >
        {title}
      </TaskLink>
      <span className={styles.status}>
        {t(`statuses.options.category.${statusCategory}`)}
      </span>
      {canRemove && (
        <Button
          variant="ghost"
          className={styles.remove}
          aria-label={t('tasks.links.remove', { key })}
          onClick={() => onRemove(id)}
        >
          <X
            className={styles.icon}
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
        </Button>
      )}
    </li>
  )
}
