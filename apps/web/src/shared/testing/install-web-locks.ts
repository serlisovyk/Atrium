export function installWebLocks() {
  const queues = new Map<string, Promise<unknown>>()

  const request = <Result>(name: string, callback: () => Promise<Result>) => {
    const previous = queues.get(name) ?? Promise.resolve()
    const current = previous.catch(() => undefined).then(callback)

    queues.set(name, current)

    return current
  }

  Object.defineProperty(navigator, 'locks', {
    value: { request },
    configurable: true,
  })
}
