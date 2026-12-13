import type { BoardCardOverlayProps } from '../../types'
import { BoardCardContent } from '../board-card-content'
import styles from './board-card-overlay.module.css'

export function BoardCardOverlay(props: BoardCardOverlayProps) {
  const { card, projectKey, projectName } = props

  return (
    <div aria-hidden="true" inert className={styles.overlay}>
      <BoardCardContent
        card={card}
        projectKey={projectKey}
        projectName={projectName}
        isLifted
      />
    </div>
  )
}
