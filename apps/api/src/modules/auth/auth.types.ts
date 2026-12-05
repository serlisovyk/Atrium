import type { AuthResponse, User } from '@atrium/shared'

export interface AuthUser {
  id: string
}

export interface AuthRequest {
  headers: Record<string, string | string[] | undefined>
  user?: AuthUser
}

export interface NewUser extends Pick<User, 'email' | 'name'> {
  passwordHash: string
}

export interface AuthResult extends AuthResponse {
  refreshToken: string
}

export interface RotatedSession {
  userId: string
  refreshToken: string
}
