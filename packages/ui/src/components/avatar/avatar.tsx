import type { AvatarProps } from '../../types'
import styles from './avatar.module.css'
import { useAvatarImage } from './hooks'
import { getAvatarTone, getInitials } from './utils'

export function Avatar(props: AvatarProps) {
  const { id, name, src, shape = 'circle', size = 'md' } = props

  const picture = src ?? undefined

  const { status, onLoad, onError } = useAvatarImage(picture)

  const initials = getInitials(name)
  const tone = getAvatarTone(id)

  return (
    <span
      role="img"
      aria-label={name}
      data-tone={tone}
      data-shape={shape}
      data-size={size}
      data-image={picture && status}
      className={styles.avatar}
    >
      <span className={styles.initials}>{initials}</span>
      {picture && status !== 'failed' && (
        <img
          src={picture}
          alt=""
          className={styles.image}
          onLoad={onLoad}
          onError={onError}
        />
      )}
    </span>
  )
}
