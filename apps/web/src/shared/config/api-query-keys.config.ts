class ApiQueryKeys {
  readonly SESSION = ['session']
  readonly ACCOUNT = ['account']

  readonly WORKSPACES = ['workspaces']

  passwordReset(token: string) {
    return ['password-reset', token]
  }

  workspace(slug: string) {
    return ['workspace', slug]
  }

  members(slug: string) {
    return [...this.workspace(slug), 'members']
  }

  invites(slug: string) {
    return [...this.workspace(slug), 'invites']
  }

  inviteLink(token: string) {
    return ['invite-link', token]
  }
}

export const API_QUERY_KEYS = new ApiQueryKeys()
