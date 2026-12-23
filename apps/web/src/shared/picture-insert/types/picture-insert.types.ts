export interface PictureFailure {
  key: string
  name: string
  text: string
}

export interface PendingPicture {
  key: string
  alt: string
  file: File
}

export interface PictureInsertStatusProps {
  isUploading: boolean
  failures: readonly PictureFailure[]
}
