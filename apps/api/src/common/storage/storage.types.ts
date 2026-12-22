import type { STORAGE_ACTION } from './storage.constants'

export type StorageAction = (typeof STORAGE_ACTION)[keyof typeof STORAGE_ACTION]

export interface StoredObject {
  body: Uint8Array
  contentType: string | undefined
}

export interface UploadRequest {
  key: string
  contentType: string
  sizeMax: number
  expiresInSeconds: number
}

export interface DownloadRequest {
  key: string
  contentType: string
  contentDisposition: string
  cacheControl: string
  signedAt: Date
  expiresInSeconds: number
}

export interface UploadForm {
  url: string
  fields: Record<string, string>
}

export interface ObjectInfo {
  size: number
  etag: string
}

export interface ObjectCopy {
  sourceKey: string
  targetKey: string
  etag: string
  contentType: string
}
