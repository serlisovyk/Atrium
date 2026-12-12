import { FormError } from '@shared/forms'
import { useDeleteTaskTemplate } from '../../hooks'
import type { TaskTemplateListProps } from '../../types'
import { TaskTemplateRow } from '../task-template-row'
import styles from './task-template-list.module.css'

export function TaskTemplateList({
  templates,
  labels,
  isReadOnly,
}: TaskTemplateListProps) {
  const { remove, isError } = useDeleteTaskTemplate()

  return (
    <>
      {isError && <FormError kind="GENERAL" />}
      <ul className={styles.list}>
        {templates.map((template) => (
          <TaskTemplateRow
            key={template.id}
            template={template}
            labels={labels}
            isReadOnly={isReadOnly}
            onDelete={() => remove(template.id)}
          />
        ))}
      </ul>
    </>
  )
}
