import { describe, expect, test } from 'vitest'
import {
  oauthCallbackQuerySchema,
  oauthParamsSchema,
  oauthProvidersResponseSchema,
} from './oauth.schemas'

describe('oauthParamsSchema', () => {
  test.each(['github', 'google'])('accepts the provider "%s"', (provider) => {
    expect(oauthParamsSchema.parse({ provider })).toEqual({ provider })
  })

  test.each(['', 'GitHub', 'gitlab'])('rejects the provider "%s"', (provider) => {
    expect(oauthParamsSchema.safeParse({ provider }).success).toBe(false)
  })
})

describe('oauthCallbackQuerySchema', () => {
  const query = { code: 'code', state: 'state', error: 'access_denied' }

  test('accepts the values a provider sends back', () => {
    expect(oauthCallbackQuerySchema.parse(query)).toEqual(query)
  })

  test.each([
    ['empty', ''],
    ['too long', 'x'.repeat(513)],
    ['repeated', ['first', 'second']],
  ])('reads a value that is %s as missing', (_label, value) => {
    const parsed = oauthCallbackQuerySchema.parse({ ...query, state: value })

    expect(parsed.state).toBeUndefined()
    expect(parsed.code).toBe('code')
  })

  test('accepts an empty query', () => {
    expect(oauthCallbackQuerySchema.parse({})).toEqual({})
  })

  test('drops the other parameters of the provider', () => {
    const parsed = oauthCallbackQuerySchema.parse({
      ...query,
      error_description: 'The user has denied access.',
    })

    expect(parsed).toEqual(query)
  })
})

describe('oauthProvidersResponseSchema', () => {
  test.each([[[]], [['github']], [['github', 'google']]])(
    'accepts the list %j',
    (items) => {
      expect(oauthProvidersResponseSchema.parse({ items })).toEqual({ items })
    },
  )

  test('rejects an unknown provider', () => {
    const list = { items: ['gitlab'] }

    expect(oauthProvidersResponseSchema.safeParse(list).success).toBe(false)
  })
})
