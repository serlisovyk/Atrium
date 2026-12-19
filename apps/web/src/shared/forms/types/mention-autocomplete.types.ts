import type { RefObject } from 'react'
import type { MentionCandidate } from '@shared/mentions'

export interface UseMentionAutocompleteProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>
}

export interface MentionSuggestionsProps {
  listId: string
  candidates: readonly MentionCandidate[]
  activeIndex: number
  label: string
  listRef: RefObject<HTMLUListElement | null>
  optionId: (index: number) => string
  onChoose: (candidate: MentionCandidate) => void
  onHover: (index: number) => void
  onReachEnd: () => void
}
