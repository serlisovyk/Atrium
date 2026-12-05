export interface AuthUser {
  id: string
}

export interface AuthRequest {
  headers: Record<string, string | string[] | undefined>
  user?: AuthUser
}
