class ApiQueryKeys {
  readonly SESSION = ['session']
  readonly ME = ['me']
  readonly ACCOUNT = ['account']

  readonly ADMIN_USERS = ['admin-users']

  readonly WORKSPACES = ['workspaces']

  adminUsers(searchTerm: string | undefined, page: number) {
    return [...this.ADMIN_USERS, { searchTerm, page }]
  }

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
