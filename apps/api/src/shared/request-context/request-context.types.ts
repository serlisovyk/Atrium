export interface RequestContext {
  tabId: string | null
  requestId: string
}

export interface HeaderSetter {
  setHeader: (name: string, value: string) => unknown
}
