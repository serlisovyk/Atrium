export interface SessionToken {
  sessionId: string
  refreshToken: string
}

export interface RotatedSession extends SessionToken {
  userId: string
}
