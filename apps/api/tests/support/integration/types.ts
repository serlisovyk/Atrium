export interface Session {
  id: string
  token: string
}

export interface Team {
  id: string
  slug: string
  owner: Session
}
