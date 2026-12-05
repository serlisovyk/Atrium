import { REFRESH_REUSE_WINDOW_MS } from './sessions.constants'

export function isOutsideReuseWindow(rotatedAt: Date, now: Date): boolean {
  return now.getTime() - rotatedAt.getTime() > REFRESH_REUSE_WINDOW_MS
}
