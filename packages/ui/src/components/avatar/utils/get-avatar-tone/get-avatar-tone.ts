import { AVATAR_TONE_COUNT, HASH_MULTIPLIER } from '../../constants'

export function getAvatarTone(id: string) {
  const hash = Array.from(id).reduce(
    (sum, character) =>
      (sum * HASH_MULTIPLIER + (character.codePointAt(0) ?? 0)) >>> 0,
    0,
  )

  return hash % AVATAR_TONE_COUNT
}
