import type { AvatarProps } from '../../types'
import styles from './avatar.module.css'
import { getAvatarTone, getInitials } from './utils'

export function Avatar({ id, name }: AvatarProps) {
  const initials = getInitials(name)
  const tone = getAvatarTone(id)

  return (
    <span role="img" aria-label={name} data-tone={tone} className={styles.avatar}>
      {initials}
    </span>
  )
}
