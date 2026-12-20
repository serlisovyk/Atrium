import type { AuthResponse } from '@atrium/shared'

export interface AuthUser {
  id: string
  sessionId: string
}

export interface AccessTokenClaims {
  user: AuthUser
  expiresAt: number
}

export interface AuthRequest {
  headers: Record<string, string | string[] | undefined>
  user?: AuthUser
}

export interface AuthResult extends AuthResponse {
  refreshToken: string
}
