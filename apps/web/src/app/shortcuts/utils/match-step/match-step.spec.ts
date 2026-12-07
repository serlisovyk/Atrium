import { describe, expect, test } from 'vitest'
import { matchStep } from './match-step'

const QUESTION_STEP = { key: '?', code: 'Slash' }

function press(init: KeyboardEventInit) {
  return new KeyboardEvent('keydown', init)
}

describe('matchStep', () => {
  describe('a typed character', () => {
    test('matches the character on any key', () => {
      expect(
        matchStep(
          press({ key: '?', code: 'Digit7', shiftKey: true }),
          QUESTION_STEP,
        ),
      ).toBe(true)
    })

    test('matches the physical Slash key with Shift whatever it types', () => {
      expect(
        matchStep(press({ key: ',', code: 'Slash', shiftKey: true }), QUESTION_STEP),
      ).toBe(true)
    })

    test('ignores the Slash key without Shift', () => {
      expect(matchStep(press({ key: '/', code: 'Slash' }), QUESTION_STEP)).toBe(
        false,
      )
    })

    test.each([{ ctrlKey: true }, { metaKey: true }])(
      'ignores a modifier held: %o',
      (modifier) => {
        expect(
          matchStep(
            press({ key: ',', code: 'Slash', shiftKey: true, ...modifier }),
            QUESTION_STEP,
          ),
        ).toBe(false)
      },
    )
  })

  describe('a physical key', () => {
    test('matches the code and ignores the typed character', () => {
      expect(matchStep(press({ key: 'п', code: 'KeyG' }), { code: 'KeyG' })).toBe(
        true,
      )
    })

    test('needs the modifier only when the step asks for it', () => {
      const step = { code: 'KeyB', withMod: true }

      expect(matchStep(press({ code: 'KeyB', ctrlKey: true }), step)).toBe(true)
      expect(matchStep(press({ code: 'KeyB' }), step)).toBe(false)
    })
  })
})
