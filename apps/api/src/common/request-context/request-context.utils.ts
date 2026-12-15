import { requestContextStorage } from './request-context.storage'

export function getTabId(): string | null {
  return requestContextStorage.getStore()?.tabId ?? null
}

export function getRequestId(): string | null {
  return requestContextStorage.getStore()?.requestId ?? null
}
