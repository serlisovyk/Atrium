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

export interface SessionEndedPayload {
  userId: string
}
