export interface FileDropZoneLabels {
  wrongType: string
  tooLarge: string
  progress: string
}

export type FileDropZoneRejection = 'wrongType' | 'tooLarge'

export interface FileDropZoneProps {
  label: string
  description: string
  labels: FileDropZoneLabels
  accept: string
  maxSize: number
  onFile: (file: File) => void
  progress?: number
  error?: string
  disabled?: boolean
  className?: string
}
