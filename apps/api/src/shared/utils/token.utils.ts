import { createHash, randomBytes } from 'node:crypto'
import {
  TOKEN_BYTES,
  TOKEN_ENCODING,
  TOKEN_HASH_ALGORITHM,
  TOKEN_HASH_ENCODING,
} from '../constants/token.constants'

export function generateToken(): string {
  return randomBytes(TOKEN_BYTES).toString(TOKEN_ENCODING)
}

export function hashToken(token: string): string {
  return createHash(TOKEN_HASH_ALGORITHM).update(token).digest(TOKEN_HASH_ENCODING)
}
