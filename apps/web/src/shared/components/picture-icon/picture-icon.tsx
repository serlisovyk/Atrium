import { Avatar } from '@atrium/ui'
import type { PictureIconProps } from '../types'
import styles from './picture-icon.module.css'

export function PictureIcon(props: PictureIconProps) {
  const { id, name, src, size = 'sm' } = props

  return (
    <span className={styles.icon} aria-hidden="true">
      <Avatar id={id} name={name} src={src} shape="square" size={size} />
    </span>
  )
}
