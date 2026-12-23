import { API_PREFIX } from '@shared/constants'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'

const ROOT = `/${API_PREFIX}`

function item(collection: string, id?: string | number) {
  return id === undefined ? collection : `${collection}/${id}`
}

function task(tasks: string, number: number) {
  const base = `${tasks}/${number}`

  return {
    root: base,
    move: `${base}/move`,
    comments: (id?: string) => item(`${base}/comments`, id),
    attachments: (id?: string) => item(`${base}/attachments`, id),
    feed: `${base}/feed`,
    links: (id?: string) => item(`${base}/links`, id),
    timeEntries: (id?: string) => item(`${base}/time-entries`, id),
    timer: `${base}/timer`,
    watch: `${base}/watch`,
  }
}

function project(workspace: string, key: string) {
  const base = `${workspace}/projects/${key}`
  const tasks = `${base}/tasks`
  const sprints = `${base}/sprints`

  return {
    root: base,
    archive: `${base}/archive`,
    icon: `${base}/icon`,
    restore: `${base}/restore`,
    board: `${base}/board`,
    analytics: `${base}/analytics`,
    workload: `${base}/analytics/workload`,
    members: `${base}/members`,
    guests: (userId?: string) => item(`${base}/guests`, userId),
    statuses: (id?: string) => item(`${base}/statuses`, id),
    statusPosition: (id: string) => `${base}/statuses/${id}/position`,
    labels: (id?: string) => item(`${base}/labels`, id),
    sprints: (id?: string) => item(sprints, id),
    sprintStart: (id: string) => `${sprints}/${id}/start`,
    sprintComplete: (id: string) => `${sprints}/${id}/complete`,
    sprintBurndown: (id: string) => `${sprints}/${id}/burndown`,
    sprintVelocity: `${sprints}/velocity`,
    sprintTimeReport: (id: string) => `${sprints}/${id}/time-report`,
    timeReport: `${base}/time-report`,
    taskTemplates: (id?: string) => item(`${base}/task-templates`, id),
    taskFromTemplate: (id: string) => `${base}/task-templates/${id}/tasks`,
    tasks: (number?: number) => item(tasks, number),
    task: (number = 1) => task(tasks, number),
    restoreTask: (number = 1) => `${tasks}/${number}/restore`,
    trash: (number?: number) => item(`${base}/trash`, number),
  }
}

function workspace(slug: string) {
  const base = `${ROOT}/workspaces/${slug}`

  return {
    root: base,
    transfer: `${base}/transfer`,
    audit: `${base}/audit`,
    search: `${base}/search`,
    icon: `${base}/icon`,
    files: `${base}/files`,
    fileConfirm: (id: string) => `${base}/files/${id}/confirm`,
    fileLinks: `${base}/files/links`,
    myTasks: `${base}/my-tasks`,
    members: (userId?: string) => item(`${base}/members`, userId),
    invites: (id?: string) => item(`${base}/invites`, id),
    projects: `${base}/projects`,
    sampleProject: `${base}/projects/sample`,
    project: (key = PROJECT_KEY) => project(base, key),
  }
}

export const API_ROUTES = {
  root: ROOT,
  health: `${ROOT}/health`,
  missing: `${ROOT}/missing`,
  probe: `${ROOT}/probe`,
  auth: {
    register: `${ROOT}/auth/register`,
    login: `${ROOT}/auth/login`,
    logout: `${ROOT}/auth/logout`,
    refresh: `${ROOT}/auth/refresh`,
    me: `${ROOT}/auth/me`,
    oauthProviders: `${ROOT}/auth/oauth`,
    oauth: (provider: string) => `${ROOT}/auth/oauth/${provider}`,
    oauthCallback: (provider: string) => `${ROOT}/auth/oauth/${provider}/callback`,
  },
  mcp: `${ROOT}/mcp`,
  mcpResourceMetadata: `/.well-known/oauth-protected-resource${ROOT}/mcp`,
  account: {
    root: `${ROOT}/account`,
    avatar: `${ROOT}/account/avatar`,
    password: `${ROOT}/account/password`,
    logoutAll: `${ROOT}/account/logout-all`,
    notificationPreferences: `${ROOT}/account/notification-preferences`,
    accessTokens: (id?: string) => item(`${ROOT}/account/access-tokens`, id),
  },
  passwordReset: (token: string) => `${ROOT}/password-reset/${token}`,
  admin: {
    users: `${ROOT}/admin/users`,
    banUser: (id: string) => `${ROOT}/admin/users/${id}/ban`,
    unbanUser: (id: string) => `${ROOT}/admin/users/${id}/unban`,
    resetLink: (id: string) => `${ROOT}/admin/users/${id}/reset-link`,
    audit: `${ROOT}/admin/audit`,
    jobs: `${ROOT}/admin/jobs`,
    runJob: (name: string) => `${ROOT}/admin/jobs/${name}/run`,
  },
  files: {
    root: `${ROOT}/files`,
    confirm: (id: string) => `${ROOT}/files/${id}/confirm`,
  },
  invites: {
    link: (token: string) => `${ROOT}/invites/${token}`,
    accept: (token: string) => `${ROOT}/invites/${token}/accept`,
  },
  notifications: {
    root: `${ROOT}/notifications`,
    unreadCount: `${ROOT}/notifications/unread-count`,
    readAll: `${ROOT}/notifications/read-all`,
    read: (id: string) => `${ROOT}/notifications/${id}/read`,
  },
  saved: {
    root: `${ROOT}/saved`,
    task: (id: string) => `${ROOT}/saved/tasks/${id}`,
    project: (id: string) => `${ROOT}/saved/projects/${id}`,
  },
  timer: {
    current: `${ROOT}/timer`,
    stop: `${ROOT}/timer/stop`,
  },
  workspaces: `${ROOT}/workspaces`,
  workspace: (slug = TEAM_SLUG) => workspace(slug),
}
