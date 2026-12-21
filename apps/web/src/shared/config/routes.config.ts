class Routes {
  readonly HOME = '/'

  readonly LOGIN = '/login'
  readonly REGISTER = '/register'

  readonly ACCOUNT = '/account'
  readonly ACCOUNT_SECURITY = '/account/security'
  readonly ACCOUNT_ACCESS_TOKENS = '/account/access-tokens'
  readonly ACCOUNT_SHORTCUTS = '/account/shortcuts'
  readonly ACCOUNT_NOTIFICATIONS = '/account/notifications'

  readonly SAVED = '/saved'

  readonly HELP = '/help'
  readonly HELP_SECTION = '/help/$section'

  readonly PRIVACY = '/privacy'

  readonly ADMIN_USERS = '/admin/users'
  readonly ADMIN_AUDIT = '/admin/audit'
  readonly ADMIN_JOBS = '/admin/jobs'

  readonly WORKSPACE = '/workspaces/$slug'
  readonly MY_TASKS = '/workspaces/$slug/my-tasks'
  readonly MEMBERS = '/workspaces/$slug/members'
  readonly SETTINGS = '/workspaces/$slug/settings'
  readonly LOG = '/workspaces/$slug/log'
  readonly PROJECTS = '/workspaces/$slug/projects'
  readonly PROJECT = '/workspaces/$slug/projects/$key'
  readonly PROJECT_SETTINGS = '/workspaces/$slug/projects/$key/settings/{-$section}'
  readonly PROJECT_ANALYTICS = '/workspaces/$slug/projects/$key/analytics'
  readonly PROJECT_TRASH = '/workspaces/$slug/projects/$key/trash'
  readonly TASK = '/workspaces/$slug/projects/$key/tasks/$number'
}

export const ROUTES = new Routes()
