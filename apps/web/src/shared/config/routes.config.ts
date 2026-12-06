class Routes {
  readonly HOME = '/'

  readonly LOGIN = '/login'
  readonly REGISTER = '/register'

  readonly ACCOUNT = '/account'

  readonly ADMIN_USERS = '/admin/users'
  readonly ADMIN_AUDIT = '/admin/audit'

  readonly WORKSPACE = '/workspaces/$slug'
  readonly MEMBERS = '/workspaces/$slug/members'
  readonly SETTINGS = '/workspaces/$slug/settings'
  readonly LOG = '/workspaces/$slug/log'
}

export const ROUTES = new Routes()
