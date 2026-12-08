import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import type { ParentTaskLinkProps } from '../../types'
import { TaskLink } from '../task-link'
import styles from './parent-task-link.module.css'

export function ParentTaskLink({ parent, projectKey }: ParentTaskLinkProps) {
  const { t } = useTranslation()

  return (
    <TaskLink
      projectKey={projectKey}
      number={parent.number}
      isReplace
      className={styles.link}
    >
      <ArrowLeft
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      {t('tasks.subtasks.parent', { key: parent.key, title: parent.title })}
    </TaskLink>
  )
}
