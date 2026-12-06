class ApiQueryKeys {
  readonly SESSION = ['session']
  readonly ACCOUNT = ['account']

  readonly WORKSPACES = ['workspaces']

  workspace(slug: string) {
    return ['workspace', slug]
  }

  members(slug: string) {
    return [...this.workspace(slug), 'members']
  }

  invites(slug: string) {
    return [...this.workspace(slug), 'invites']
  }
}

export const API_QUERY_KEYS = new ApiQueryKeys()
