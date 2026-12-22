import { useTranslation } from 'react-i18next'
import { AvatarStack } from '@atrium/ui'
import { useProjectPresence } from '@shared/realtime'
import { useSessionQuery } from '@features/auth'
import { useProject } from '../../hooks'

export function ProjectPresence() {
  const { t } = useTranslation()

  const { user } = useSessionQuery()

  const { id: projectId } = useProject()

  const others = useProjectPresence(projectId).filter(({ id }) => id !== user?.id)

  const names = others.map(({ name }) => name).join(', ')

  const users = others.map(({ id, name, avatarUrl }) => ({
    id,
    name,
    src: avatarUrl,
  }))

  return <AvatarStack users={users} label={t('projects.presence', { names })} />
}
