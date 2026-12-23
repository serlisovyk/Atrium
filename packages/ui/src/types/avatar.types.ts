export type AvatarShape = 'circle' | 'square'

export type AvatarSize = 'sm' | 'md' | 'lg'

export interface AvatarProps {
  id: string
  name: string
  src?: string | null
  shape?: AvatarShape
  size?: AvatarSize
  isAnonymous?: boolean
}
