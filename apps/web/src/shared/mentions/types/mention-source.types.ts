export interface MentionCandidate {
  userId: string
  name: string
  email: string
}

export interface MentionSource {
  candidates: readonly MentionCandidate[]
  hasMore: boolean
  loadMore: () => void
  search: (query: string | null) => void
}
