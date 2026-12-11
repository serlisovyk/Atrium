import { STALE_BUNDLE_MESSAGES } from '../../constants'

export function isStaleBundleError(error: unknown) {
  if (!(error instanceof Error)) return false

  return STALE_BUNDLE_MESSAGES.some((message) => error.message.includes(message))
}
