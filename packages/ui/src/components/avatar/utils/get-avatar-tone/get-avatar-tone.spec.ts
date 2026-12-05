import { describe, expect, test } from 'vitest'
import { AVATAR_TONE_COUNT } from '../../constants'
import { getAvatarTone } from './get-avatar-tone'

const IDS = Array.from({ length: 50 }, (_, index) => `user-${index}`)

describe('getAvatarTone', () => {
  test('gives the same tone for the same id', () => {
    expect(getAvatarTone('0b9f3c1e-user')).toBe(getAvatarTone('0b9f3c1e-user'))
  })

  test('stays inside the palette', () => {
    const tones = IDS.map(getAvatarTone)

    expect(tones.every((tone) => tone >= 0 && tone < AVATAR_TONE_COUNT)).toBe(true)
  })

  test('uses every tone of the palette across many ids', () => {
    const tones = new Set(IDS.map(getAvatarTone))

    expect(tones.size).toBe(AVATAR_TONE_COUNT)
  })
})
