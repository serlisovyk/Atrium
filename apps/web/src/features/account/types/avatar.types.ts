import type { User } from '@atrium/shared'

export interface AvatarSettingsProps {
  user: User
}

export interface AvatarUploadProps {
  progress: number | undefined
  error: string | undefined
  isUploading: boolean
  onFile: (file: File) => void
  onCancel: () => void
}
