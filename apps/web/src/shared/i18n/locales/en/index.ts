import type { LocaleShape } from '../../types'
import type { uk } from '../uk'
import { accessTokens } from './access-tokens'
import { account } from './account'
import { admin } from './admin'
import { analytics } from './analytics'
import { audit } from './audit'
import { auth } from './auth'
import { backlog } from './backlog'
import { board } from './board'
import { commands } from './commands'
import { common, markdown, invalidLink, notFound, errorPage } from './common'
import { errors } from './errors'
import { forms } from './forms'
import { help } from './help'
import { invite } from './invite'
import { invites } from './invites'
import { labels } from './labels'
import { members } from './members'
import { myTasks } from './my-tasks'
import { notifications } from './notifications'
import { onboarding } from './onboarding'
import { overview } from './overview'
import { passwordReset } from './password-reset'
import { preferences } from './preferences'
import { privacy } from './privacy'
import { projects } from './projects'
import { roles } from './roles'
import { saved } from './saved'
import { search } from './search'
import { shell } from './shell'
import { shortcuts } from './shortcuts'
import { sprints } from './sprints'
import { statuses } from './statuses'
import { taskList } from './task-list'
import { taskTemplates } from './task-templates'
import { tasks } from './tasks'
import { timeReport } from './time-report'
import { titles } from './titles'
import { trash } from './trash'
import { upload } from './upload'
import { watching } from './watching'
import { workspaces } from './workspaces'

export const en = {
  common,
  shell,
  shortcuts,
  search,
  commands,
  preferences,
  accessTokens,
  account,
  upload,
  auth,
  passwordReset,
  roles,
  members,
  invites,
  admin,
  audit,
  notifications,
  saved,
  watching,
  workspaces,
  projects,
  statuses,
  taskTemplates,
  labels,
  board,
  myTasks,
  taskList,
  tasks,
  markdown,
  forms,
  errors,
  invite,
  invalidLink,
  notFound,
  errorPage,
  sprints,
  backlog,
  timeReport,
  analytics,
  trash,
  overview,
  onboarding,
  help,
  privacy,
  titles,
} as const satisfies LocaleShape<typeof uk>
