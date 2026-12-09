import type { AvatarProps } from './avatar.types'

export interface AvatarStackProps {
  users: readonly AvatarProps[]
  label: string
  limit?: number
}
