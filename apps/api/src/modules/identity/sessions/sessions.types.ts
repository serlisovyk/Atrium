import type { Prisma, SelectQuery } from '@common/prisma'
import type { REFRESH_TOKEN_ROTATION_SELECT } from './sessions.constants'

export interface SessionToken {
  sessionId: string
  refreshToken: string
}

export interface RotatedSession extends SessionToken {
  userId: string
}

export interface NewRefreshToken {
  userId: string
  sessionId: string
  tokenHash: string
  expiresAt: Date
}

export type RefreshTokenRotationRow = Prisma.RefreshTokenGetPayload<
  SelectQuery<typeof REFRESH_TOKEN_ROTATION_SELECT>
>

export interface SessionEndedPayload {
  userId: string
}
