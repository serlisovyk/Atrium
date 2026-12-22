import { randomUUID } from 'node:crypto'
import {
  ACCOUNT_KEY_PREFIX,
  TEMPORARY_KEY_PREFIX,
  UNAVAILABLE_OBJECT_ERRORS,
  WORKSPACE_KEY_PREFIX,
} from './storage.constants'
import type { StorageAction } from './storage.types'

export function toTemporaryKey(): string {
  return `${TEMPORARY_KEY_PREFIX}/${randomUUID()}`
}

export function toAccountKey(userId: string, temporaryKey: string): string {
  return `${ACCOUNT_KEY_PREFIX}/${userId}/${toKeyName(temporaryKey)}`
}

export function toWorkspaceKey(workspaceId: string, temporaryKey: string): string {
  return `${WORKSPACE_KEY_PREFIX}/${workspaceId}/${toKeyName(temporaryKey)}`
}

export function toPreviewKey(key: string): string {
  return `${key}-preview`
}

export function isObjectUnavailable(error: unknown): boolean {
  return error instanceof Error && UNAVAILABLE_OBJECT_ERRORS.includes(error.name)
}

export function toStorageError(action: StorageAction, error: unknown): Error {
  const reason = error instanceof Error ? error.name : typeof error

  return new Error(`Storage ${action} failed: ${reason}`)
}

function toKeyName(temporaryKey: string): string {
  return temporaryKey.slice(`${TEMPORARY_KEY_PREFIX}/`.length)
}
