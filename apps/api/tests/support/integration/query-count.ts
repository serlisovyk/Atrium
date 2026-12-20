import { PrismaPg } from '@prisma/adapter-pg'

export interface QueryCounter {
  count: () => number
  reset: () => void
  stop: () => void
}

export async function startQueryCounter(): Promise<QueryCounter> {
  const connection = await new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? '',
  }).connect()

  const adapterPrototype = Reflect.getPrototypeOf(connection) ?? {}

  const queryable = Reflect.getPrototypeOf(adapterPrototype) ?? {}

  await connection.dispose()

  const original: unknown = Reflect.get(queryable, 'performIO')

  if (typeof original !== 'function') {
    throw new Error('The driver adapter no longer has performIO')
  }

  let total = 0

  const performIO = function performIO(this: unknown, query: unknown): unknown {
    total += 1

    return Reflect.apply(original, this, [query])
  }

  Reflect.set(queryable, 'performIO', performIO)

  return {
    count: () => total,
    reset: () => {
      total = 0
    },
    stop: () => {
      Reflect.set(queryable, 'performIO', original)
    },
  }
}
