import type { DateFieldQuickActionsProps } from '@ui/types'
import { Button } from '../../button'
import styles from './date-field-quick-actions.module.css'

export function DateFieldQuickActions(props: DateFieldQuickActionsProps) {
  const { labels, onAction, onClear } = props

  return (
    <div className={styles.actions}>
      <Button className={styles.action} onClick={() => onAction('today')}>
        {labels.today}
      </Button>
      <Button className={styles.action} onClick={() => onAction('tomorrow')}>
        {labels.tomorrow}
      </Button>
      <Button className={styles.action} onClick={() => onAction('nextMonday')}>
        {labels.nextMonday}
      </Button>
      <Button className={styles.action} onClick={() => onAction('inOneWeek')}>
        {labels.inOneWeek}
      </Button>
      <Button className={styles.action} variant="ghost" onClick={onClear}>
        {labels.clear}
      </Button>
    </div>
  )
}
