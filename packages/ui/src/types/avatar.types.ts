export type AvatarShape = 'circle' | 'square'

export interface AvatarProps {
  id: string
  name: string
  src?: string
  shape?: AvatarShape
}
