export type AvatarImageStatus = 'loading' | 'loaded' | 'failed'

export interface AvatarImageState {
  src: string | undefined
  status: AvatarImageStatus
}

export interface AvatarImageHandlers {
  status: AvatarImageStatus
  onLoad: () => void
  onError: () => void
}
