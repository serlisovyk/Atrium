import type {
  CreateAccountFileRequest,
  CreateFileUploadResponse,
  CreateWorkspaceFileRequest,
} from '@atrium/shared'

export interface AccountUploadTarget {
  purpose: CreateAccountFileRequest['purpose']
}

export interface WorkspaceUploadTarget {
  purpose: CreateWorkspaceFileRequest['purpose']
  slug: string
}

export type UploadTarget = AccountUploadTarget | WorkspaceUploadTarget

export type UploadBody = CreateAccountFileRequest | CreateWorkspaceFileRequest

export type UploadErrorKind = 'type' | 'size' | 'invalid' | 'network' | 'storage'

export interface StartUploadRequest {
  target: UploadTarget
  body: UploadBody
  signal: AbortSignal
}

export interface ConfirmUploadRequest {
  target: UploadTarget
  fileId: string
  signal: AbortSignal
}

export interface StorageUploadRequest {
  upload: CreateFileUploadResponse['upload']
  file: File
  signal: AbortSignal
  onProgress: (percent: number) => void
}

export interface UploadFileRequest {
  target: UploadTarget
  file: File
  signal: AbortSignal
  onProgress: (percent: number) => void
}
