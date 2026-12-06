class Routes {
  readonly HOME = '/'

  readonly LOGIN = '/login'
  readonly REGISTER = '/register'

  readonly ACCOUNT = '/account'

  readonly ADMIN_USERS = '/admin/users'
  readonly ADMIN_AUDIT = '/admin/audit'

  readonly WORKSPACE = '/w/$slug'
  readonly MEMBERS = '/w/$slug/members'
  readonly SETTINGS = '/w/$slug/settings'
  readonly LOG = '/w/$slug/log'
}

export const ROUTES = new Routes()
