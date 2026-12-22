import type { AvatarStackProps } from '../../types'
import { Avatar } from '../avatar'
import { Tooltip } from '../tooltip'
import styles from './avatar-stack.module.css'
import { AVATAR_STACK_LIMIT } from './constants'

export function AvatarStack({
  users,
  label,
  limit = AVATAR_STACK_LIMIT,
}: AvatarStackProps) {
  if (users.length === 0) return null

  const shown = users.slice(0, limit)
  const rest = users.slice(limit)

  return (
    <div role="group" aria-label={label} className={styles.stack}>
      {shown.map(({ id, name, src }) => (
        <div key={id} className={styles.item}>
          <Tooltip label={name} placement="bottom">
            <Avatar id={id} name={name} src={src} />
          </Tooltip>
        </div>
      ))}
      {rest.length > 0 && (
        <div className={styles.item}>
          <Tooltip
            placement="bottom"
            label={
              <span className={styles.names}>
                {rest.map(({ id, name }) => (
                  <span key={id}>{name}</span>
                ))}
              </span>
            }
          >
            <span aria-hidden="true" className={styles.more}>
              +{rest.length}
            </span>
          </Tooltip>
        </div>
      )}
    </div>
  )
}
