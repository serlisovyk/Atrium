import type * as argon2 from 'argon2'

const CHEAP_OPTIONS = { memoryCost: 1024, timeCost: 1, parallelism: 1 } as const

interface CheapHashOptions extends argon2.HashOptions {
  raw?: boolean
}

interface RawHashOptions extends argon2.HashOptions {
  raw: true
}

interface TextHashOptions extends argon2.HashOptions {
  raw?: false
}

function createCheapHash(actual: typeof argon2) {
  function hash(plain: Buffer | string, options: RawHashOptions): Promise<Buffer>
  function hash(plain: Buffer | string, options?: TextHashOptions): Promise<string>
  function hash(plain: Buffer | string, options?: CheapHashOptions) {
    if (options?.raw) {
      return actual.hash(plain, { ...CHEAP_OPTIONS, ...options, raw: true })
    }

    return actual.hash(plain, { ...CHEAP_OPTIONS, ...options, raw: false })
  }

  return hash
}

export function withCheapArgon2(actual: typeof argon2) {
  return { ...actual, hash: createCheapHash(actual) }
}
