import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { ProjectGuestRow } from '../project-guest-row'
import type { ProjectGuestListProps } from '../../types'
import styles from './project-guest-list.module.css'

export function ProjectGuestList({
  guests,
  isPending,
  onRemove,
}: ProjectGuestListProps) {
  const { t } = useTranslation()

  if (guests.length === 0) return <p>{t('projects.guests.empty')}</p>

  return (
    <ul className={styles.list}>
      {guests.map(({ userId, name, email, avatarUrl }) => (
        <ProjectGuestRow
          key={userId}
          userId={userId}
          name={name}
          email={email}
          avatarUrl={avatarUrl}
        >
          <Button
            variant="secondary"
            disabled={isPending}
            aria-label={t('projects.guests.removeLabel', { name })}
            onClick={() => onRemove(userId)}
          >
            {t('projects.guests.remove')}
          </Button>
        </ProjectGuestRow>
      ))}
    </ul>
  )
}
