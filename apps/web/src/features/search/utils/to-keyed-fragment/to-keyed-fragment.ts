import type { SearchFragmentPiece } from '@atrium/shared'
import type { KeyedFragmentPiece } from '../../types'

export function toKeyedFragment(pieces: readonly SearchFragmentPiece[]) {
  let offset = 0

  return pieces.map((piece): KeyedFragmentPiece => {
    const keyed = { ...piece, offset }

    offset += piece.text.length

    return keyed
  })
}
