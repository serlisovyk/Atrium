import type { AvatarProps } from '../../types'
import styles from './avatar.module.css'
import { useAvatarImage } from './hooks'
import { getAvatarTone, getInitials } from './utils'

export function Avatar({ id, name, src, shape = 'circle' }: AvatarProps) {
  const { status, onLoad, onError } = useAvatarImage(src)

  const initials = getInitials(name)
  const tone = getAvatarTone(id)

  return (
    <span
      role="img"
      aria-label={name}
      data-tone={tone}
      data-shape={shape}
      data-image={src && status}
      className={styles.avatar}
    >
      <span className={styles.initials}>{initials}</span>
      {src && status !== 'failed' && (
        <img
          src={src}
          alt=""
          className={styles.image}
          onLoad={onLoad}
          onError={onError}
        />
      )}
    </span>
  )
}
