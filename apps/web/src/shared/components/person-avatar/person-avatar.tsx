import { useTranslation } from 'react-i18next'
import { Avatar } from '@atrium/ui'
import { getPersonName } from '@shared/utils/get-person-name'
import type { PersonAvatarProps } from '../types'

export function PersonAvatar({ person }: PersonAvatarProps) {
  const { t } = useTranslation()

  const name = getPersonName(person?.name, t)

  if (!person) return <Avatar id={name} name={name} isAnonymous />

  return <Avatar id={person.id} name={name} src={person.avatarUrl} />
}
