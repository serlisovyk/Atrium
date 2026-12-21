interface StoredValue {
  value: string
  expiresAt: number | null
}

type Command = () => unknown

const NO_KEY = -2

const NO_TTL = -1

export class FakeRedis {
  private readonly values = new Map<string, StoredValue>()

  private failure: Error | null = null

  failWith(error: Error | null): void {
    this.failure = error
  }

  flush(prefix = ''): void {
    for (const key of this.values.keys()) {
      if (key.startsWith(prefix)) this.values.delete(key)
    }
  }

  isUp(): Promise<boolean> {
    return Promise.resolve(!this.failure)
  }

  get(key: string): Promise<string | null> {
    return this.run(() => this.read(key)?.value ?? null)
  }

  pttl(key: string): Promise<number> {
    return this.run(() => this.pttlSync(key))
  }

  incr(key: string): Promise<number> {
    return this.run(() => this.incrSync(key))
  }

  set(
    key: string,
    value: number,
    _px: 'PX',
    ttl: number,
    _nx: 'NX',
  ): Promise<'OK' | null> {
    return this.run(() => this.setSync(key, value, ttl))
  }

  del(key: string): Promise<number> {
    return this.run(() => Number(this.values.delete(key)))
  }

  multi() {
    const queue: Command[] = []

    const chain = {
      set: (key: string, value: number, _px: 'PX', ttl: number, _nx: 'NX') => {
        queue.push(() => this.setSync(key, value, ttl))

        return chain
      },
      incr: (key: string) => {
        queue.push(() => this.incrSync(key))

        return chain
      },
      pttl: (key: string) => {
        queue.push(() => this.pttlSync(key))

        return chain
      },
      exec: () =>
        this.run(() => queue.map((command): [null, unknown] => [null, command()])),
    }

    return chain
  }

  private run<T>(command: () => T): Promise<T> {
    if (this.failure) return Promise.reject(this.failure)

    return Promise.resolve(command())
  }

  private read(key: string): StoredValue | undefined {
    const storedEntry = this.values.get(key)

    if (storedEntry?.expiresAt != null && storedEntry.expiresAt <= Date.now()) {
      this.values.delete(key)

      return undefined
    }

    return storedEntry
  }

  private setSync(key: string, value: number, ttl: number): 'OK' | null {
    if (this.read(key)) return null

    this.values.set(key, { value: String(value), expiresAt: Date.now() + ttl })

    return 'OK'
  }

  private incrSync(key: string): number {
    const storedEntry = this.read(key) ?? { value: '0', expiresAt: null }

    const next = Number(storedEntry.value) + 1

    this.values.set(key, { ...storedEntry, value: String(next) })

    return next
  }

  private pttlSync(key: string): number {
    const storedEntry = this.read(key)

    if (!storedEntry) return NO_KEY

    if (storedEntry.expiresAt === null) return NO_TTL

    return storedEntry.expiresAt - Date.now()
  }
}

export const fakeRedis = new FakeRedis()
