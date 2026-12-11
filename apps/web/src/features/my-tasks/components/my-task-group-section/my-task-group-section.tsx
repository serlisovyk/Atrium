import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import type { MyTaskGroupSectionProps } from '../../types'
import { MyTaskRow } from '../my-task-row'
import styles from './my-task-group-section.module.css'

export function MyTaskGroupSection({ group }: MyTaskGroupSectionProps) {
  const { labelKey, items } = group

  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.group}>
      <div className={styles.header}>
        <h2 id={headingId} className={styles.title}>
          {t(labelKey)}
        </h2>
        <Badge>{items.length}</Badge>
      </div>
      <ul className={styles.list}>
        {items.map((item) => (
          <MyTaskRow key={item.myTask.task.id} item={item} />
        ))}
      </ul>
    </section>
  )
}
