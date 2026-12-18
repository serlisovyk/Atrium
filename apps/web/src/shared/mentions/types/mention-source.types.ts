export interface MentionCandidate {
  userId: string
  name: string
  email: string
}

export interface MentionCandidates {
  candidates: readonly MentionCandidate[]
}

export type UseMentionCandidates = (query: string) => MentionCandidates
