import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@atrium/ui'
import { StatusSwatch } from '@features/statuses'
import type { BoardColumnFrameProps } from '../../types'
import styles from './board-column-frame.module.css'

export function BoardColumnFrame(props: BoardColumnFrameProps) {
  const {
    status,
    count,
    titleContent,
    headingProps,
    isDraggable = false,
    actions,
    notice,
    children,
    ...sectionProps
  } = props

  const { t } = useTranslation()

  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className={styles.column} {...sectionProps}>
      <div className={styles.header}>
        <div
          className={styles.heading}
          data-draggable={isDraggable}
          {...headingProps}
        >
          <StatusSwatch color={status.color} />
          <h2 id={headingId} className={styles.title}>
            {titleContent ?? status.name}
          </h2>
          <Badge>{count}</Badge>
        </div>
        {actions}
      </div>
      {notice && <p className={styles.notice}>{notice}</p>}
      {!notice && count === 0 && <p className={styles.empty}>{t('board.empty')}</p>}
      {count > 0 && <ul className={styles.list}>{children}</ul>}
    </section>
  )
}
