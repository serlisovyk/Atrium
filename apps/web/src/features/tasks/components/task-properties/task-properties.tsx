import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskPropertiesProps } from '../../types'
import { DeleteTaskButton } from '../delete-task-button'
import { TaskLabels } from '../task-labels'
import { TaskProperty } from '../task-property'
import { TaskTime } from '../task-time'
import styles from './task-properties.module.css'

export function TaskProperties(props: TaskPropertiesProps) {
  const { task, projectKey, isArchived, access, fields, subtaskCount } = props

  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.panel}>
      <h3 id={headingId} className={styles.title}>
        {t('tasks.properties.title')}
      </h3>
      <div className={styles.fields}>
        {fields.map((field) => (
          <TaskProperty
            key={field.name}
            task={task}
            projectKey={projectKey}
            field={field}
          />
        ))}
      </div>
      <TaskLabels task={task} projectKey={projectKey} canEdit={access.canEdit} />
      <TaskTime task={task} projectKey={projectKey} isArchived={isArchived} />
      {access.canDelete && (
        <DeleteTaskButton
          task={task}
          projectKey={projectKey}
          subtaskCount={subtaskCount}
        />
      )}
    </section>
  )
}
