import { Avatar } from '@atrium/ui'
import { ButtonLink } from '@shared/components/button-link'
import { ROUTES } from '@shared/config'
import { useSessionQuery } from '../../queries'
import styles from './user-link.module.css'

export function UserLink() {
  const { user } = useSessionQuery()

  if (!user) return null

  const { id, name, avatarUrl } = user

  return (
    <ButtonLink
      to={ROUTES.ACCOUNT}
      variant="ghost"
      className={styles.link}
      aria-label={name}
    >
      <Avatar id={id} name={name} src={avatarUrl} />
      <span className={styles.name}>{name}</span>
    </ButtonLink>
  )
}
