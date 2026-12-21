class StubMediaQueryList extends EventTarget implements MediaQueryList {
  readonly media: string
  matches: boolean
  onchange = null
  listenerCount = 0

  constructor(media: string, matches: boolean) {
    super()
    this.media = media
    this.matches = matches
  }

  addListener() {
    return
  }

  removeListener() {
    return
  }

  override addEventListener(...args: Parameters<EventTarget['addEventListener']>) {
    this.listenerCount += 1
    super.addEventListener(...args)
  }

  override removeEventListener(
    ...args: Parameters<EventTarget['removeEventListener']>
  ) {
    this.listenerCount -= 1
    super.removeEventListener(...args)
  }
}

export function stubMatchMedia(
  isMatching = false,
  overrides: Readonly<Record<string, boolean>> = {},
) {
  const queries: StubMediaQueryList[] = []

  let isCurrentlyMatching = isMatching

  window.matchMedia = (media) => {
    const query = new StubMediaQueryList(
      media,
      overrides[media] ?? isCurrentlyMatching,
    )

    queries.push(query)

    return query
  }

  const emitChange = (matches: boolean) => {
    isCurrentlyMatching = matches

    for (const query of queries) {
      query.matches = matches
      query.dispatchEvent(Object.assign(new Event('change'), { matches }))
    }
  }

  const getListenerCount = () => {
    const listenerCount = queries.reduce(
      (count, query) => count + query.listenerCount,
      0,
    )

    return listenerCount
  }

  return { emitChange, getListenerCount }
}
