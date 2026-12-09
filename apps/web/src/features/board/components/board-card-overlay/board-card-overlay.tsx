import type { BoardCardOverlayProps } from '../../types'
import { BoardCardContent } from '../board-card-content'
import styles from './board-card-overlay.module.css'

export function BoardCardOverlay({ card, projectKey }: BoardCardOverlayProps) {
  return (
    <div aria-hidden="true" inert className={styles.overlay}>
      <BoardCardContent card={card} projectKey={projectKey} isLifted />
    </div>
  )
}
