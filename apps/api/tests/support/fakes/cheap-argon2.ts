import type * as argon2 from 'argon2'

const CHEAP_OPTIONS = { memoryCost: 1024, timeCost: 1, parallelism: 1 } as const

export function withCheapArgon2(actual: typeof argon2): typeof argon2 {
  return {
    ...actual,
    hash: ((plain, options) =>
      actual.hash(plain, { ...CHEAP_OPTIONS, ...options })) as typeof argon2.hash,
  }
}
