class Routes {
  readonly HOME = '/'

  readonly LOGIN = '/login'

  readonly REGISTER = '/register'

  readonly ACCOUNT = '/account'

  readonly WORKSPACE = '/w/$slug'

  readonly MEMBERS = '/w/$slug/members'

  readonly SETTINGS = '/w/$slug/settings'
}

export const ROUTES = new Routes()
