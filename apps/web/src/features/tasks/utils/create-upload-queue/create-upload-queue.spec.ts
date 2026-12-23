import { describe, expect, test } from 'vitest'
import { createUploadQueue } from './create-upload-queue'

function createJobs() {
  const started: string[] = []
  const signals = new Map<string, AbortSignal>()
  const finishers = new Map<string, () => void>()

  const jobOf = (id: string) => (signal: AbortSignal) => {
    const { promise, resolve } = Promise.withResolvers<undefined>()

    started.push(id)
    signals.set(id, signal)
    finishers.set(id, () => resolve(undefined))
    signal.addEventListener('abort', () => resolve(undefined))

    return promise
  }

  const finish = async (id: string) => {
    finishers.get(id)?.()
    await Promise.resolve()
    await Promise.resolve()
  }

  return { started, signals, jobOf, finish }
}

describe('createUploadQueue', () => {
  test('runs as many jobs at once as the limit, the next one when one ends', async () => {
    const { started, jobOf, finish } = createJobs()
    const queue = createUploadQueue(2)

    for (const id of ['a', 'b', 'c']) queue.add(id, jobOf(id))

    expect(started).toEqual(['a', 'b'])

    await finish('a')

    expect(started).toEqual(['a', 'b', 'c'])
  })

  test('aborts a running job and drops a waiting one', async () => {
    const { started, signals, jobOf, finish } = createJobs()
    const queue = createUploadQueue(1)

    for (const id of ['a', 'b', 'c']) queue.add(id, jobOf(id))

    queue.cancel('b')
    queue.cancel('a')
    await finish('a')

    expect(signals.get('a')?.aborted).toBe(true)
    expect(started).toEqual(['a', 'c'])
  })

  test('aborts everything and starts nothing more', async () => {
    const { started, signals, jobOf, finish } = createJobs()
    const queue = createUploadQueue(1)

    queue.add('a', jobOf('a'))
    queue.add('b', jobOf('b'))
    queue.cancelAll()
    await finish('a')

    expect(signals.get('a')?.aborted).toBe(true)
    expect(started).toEqual(['a'])
  })
})
