export interface MentionCandidate {
  userId: string
  name: string
  email: string
}

export interface MentionSource {
  candidates: readonly MentionCandidate[]
  search: (query: string | null) => void
}
