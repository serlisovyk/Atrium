export interface AvatarPerson {
  id: string
  name: string
  avatarUrl: string | null
}

export interface PersonAvatarProps {
  person: AvatarPerson | null
}
