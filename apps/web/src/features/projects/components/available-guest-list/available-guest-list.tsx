import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import { ProjectGuestRow } from '../project-guest-row'
import type { AvailableGuestListProps } from '../../types'
import styles from './available-guest-list.module.css'

export function AvailableGuestList(props: AvailableGuestListProps) {
  const { guests, hasWorkspaceGuests, isPending, onAdd } = props

  const { t } = useTranslation()

  const headingId = useId()

  const { slug } = useWorkspace()

  if (!hasWorkspaceGuests) {
    return (
      <p>
        {t('projects.guests.noWorkspaceGuests')}{' '}
        <Link to={ROUTES.MEMBERS} params={{ slug }}>
          {t('projects.guests.inviteLink')}
        </Link>
      </p>
    )
  }

  return (
    <div className={styles.available}>
      <h3 id={headingId} className={styles.title}>
        {t('projects.guests.addTitle')}
      </h3>
      {guests.length === 0 && <p>{t('projects.guests.allAdded')}</p>}
      {guests.length > 0 && (
        <ul aria-labelledby={headingId} className={styles.list}>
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
                aria-label={t('projects.guests.addLabel', { name })}
                onClick={() => onAdd(userId)}
              >
                {t('projects.guests.add')}
              </Button>
            </ProjectGuestRow>
          ))}
        </ul>
      )}
    </div>
  )
}
