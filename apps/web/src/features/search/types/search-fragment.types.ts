import type { SearchFragmentPiece } from '@atrium/shared'

export interface KeyedFragmentPiece extends SearchFragmentPiece {
  offset: number
}

export interface SearchFragmentProps {
  pieces: readonly SearchFragmentPiece[]
}
