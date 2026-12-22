import { randomUUID } from 'node:crypto'
import { TEMPORARY_KEY_PREFIX } from './storage.constants'
import type { StorageAction } from './storage.types'

export function toTemporaryKey(): string {
  return `${TEMPORARY_KEY_PREFIX}/${randomUUID()}`
}

export function toStorageError(action: StorageAction, error: unknown): Error {
  const reason = error instanceof Error ? error.name : typeof error

  return new Error(`Storage ${action} failed: ${reason}`)
}
