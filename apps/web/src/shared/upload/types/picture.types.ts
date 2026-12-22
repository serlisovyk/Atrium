import type { ReactNode } from 'react'
import type { UploadTarget } from './upload.types'

export interface PictureTexts {
  changeLabel: string
  removeLabel: string
  removeTitle: string
  removeDescription: string
}

export interface PictureSave {
  setPicture: (fileId: string, options: { onSuccess: () => void }) => void
  isPending: boolean
  error: Error | null
  reset: () => void
}

export interface PictureRemoval {
  removePicture: (variables: undefined, options: { onSuccess: () => void }) => void
  isPending: boolean
  isError: boolean
  reset: () => void
}

export interface PictureSettingsProps {
  target: UploadTarget
  picture: ReactNode
  details?: ReactNode
  hasPicture: boolean
  canChange: boolean
  texts: PictureTexts
  save: PictureSave
  removal: PictureRemoval
}

export interface PictureControlsProps {
  target: UploadTarget
  hasPicture: boolean
  texts: PictureTexts
  save: PictureSave
  removal: PictureRemoval
}

export interface PictureUploadProps {
  target: UploadTarget
  progress: number | undefined
  error: string | undefined
  isUploading: boolean
  onFile: (file: File) => void
  onCancel: () => void
}
