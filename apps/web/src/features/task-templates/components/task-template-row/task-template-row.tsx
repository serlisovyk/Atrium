import { LabelChip } from '@atrium/ui'
import type { TaskTemplateRowProps } from '../../types'
import { DeleteTaskTemplateControl } from '../delete-task-template-control'
import { EditTaskTemplateControl } from '../edit-task-template-control'
import styles from './task-template-row.module.css'

export function TaskTemplateRow(props: TaskTemplateRowProps) {
  const { template, labels, isReadOnly, onDelete } = props

  const { name, titlePrefix, labelIds } = template

  const templateLabels = labels.filter(({ id }) => labelIds.includes(id))

  return (
    <li className={styles.row}>
      <div className={styles.identity}>
        <span className={styles.name}>{name}</span>
        {titlePrefix && <span className={styles.prefix}>{titlePrefix}</span>}
        {templateLabels.map((label) => (
          <LabelChip key={label.id} name={label.name} color={label.color} />
        ))}
      </div>
      {!isReadOnly && (
        <div className={styles.actions}>
          <EditTaskTemplateControl template={template} />
          <DeleteTaskTemplateControl template={template} onDelete={onDelete} />
        </div>
      )}
    </li>
  )
}
