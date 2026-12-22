import type { STORAGE_ACTION } from './storage.constants'

export type StorageAction = (typeof STORAGE_ACTION)[keyof typeof STORAGE_ACTION]

export interface StoredObject {
  body: Uint8Array
  contentType: string | undefined
}
