class ApiRoutes {
  private readonly AUTH = '/auth'

  readonly LOGIN = `${this.AUTH}/login`

  readonly REGISTER = `${this.AUTH}/register`

  readonly REFRESH = `${this.AUTH}/refresh`

  readonly LOGOUT = `${this.AUTH}/logout`

  readonly ME = `${this.AUTH}/me`
}

export const API_ROUTES = new ApiRoutes()
