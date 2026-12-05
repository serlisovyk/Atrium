import { createHash, randomBytes } from 'node:crypto'
import {
  REFRESH_REUSE_WINDOW_MS,
  REFRESH_TOKEN_BYTES,
  TOKEN_ENCODING,
  TOKEN_HASH_ALGORITHM,
  TOKEN_HASH_ENCODING,
} from './sessions.constants'

export function generateRefreshToken(): string {
  return randomBytes(REFRESH_TOKEN_BYTES).toString(TOKEN_ENCODING)
}

export function hashRefreshToken(refreshToken: string): string {
  return createHash(TOKEN_HASH_ALGORITHM)
    .update(refreshToken)
    .digest(TOKEN_HASH_ENCODING)
}

export function isOutsideReuseWindow(rotatedAt: Date, now: Date): boolean {
  return now.getTime() - rotatedAt.getTime() > REFRESH_REUSE_WINDOW_MS
}
