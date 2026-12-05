class ApiRoutes {
  private readonly AUTH = '/auth'

  readonly LOGIN = `${this.AUTH}/login`

  readonly REGISTER = `${this.AUTH}/register`

  readonly REFRESH = `${this.AUTH}/refresh`

  readonly LOGOUT = `${this.AUTH}/logout`

  readonly ME = `${this.AUTH}/me`

  readonly ACCOUNT = '/account'

  readonly WORKSPACES = '/workspaces'

  workspace(slug: string) {
    return `${this.WORKSPACES}/${encodeURIComponent(slug)}`
  }
}

export const API_ROUTES = new ApiRoutes()
