export interface AttachmentUpload {
  id: string
  name: string
  progress: number
  isStarted: boolean
  error?: unknown
}

export interface UploadQueue {
  add: (id: string, job: (signal: AbortSignal) => Promise<void>) => void
  cancel: (id: string) => void
  cancelAll: () => void
}

export interface TaskAttachmentUploadProps {
  upload: AttachmentUpload
  onCancel: (id: string) => void
}
