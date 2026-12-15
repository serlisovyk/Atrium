import type { INestApplicationContext, Type } from '@nestjs/common'
import type {
  CreateInviteRequest,
  StatusColor,
  UpdateTaskRequest,
  CreateTaskRequest,
  User,
} from '@atrium/shared'
import type { WorkspaceContext } from '@modules/workspaces/access'
import type { DemoDatesRepository } from './demo-dates.repository'
import type { DemoClock } from './demo.clock'
import type { DemoRegistry } from './demo.registry'

export type DemoProfile = Partial<Omit<User, 'email' | 'id' | 'name'>>

export type InviteTerms = Pick<CreateInviteRequest, 'expiresInDays' | 'maxUses'>

export interface DemoInvite {
  id: string
  token: string
}

export interface DemoLoginNote {
  role: string
  note: string
}

export interface DemoPersonSpec {
  key: string
  email: string
  name: string
  profile?: DemoProfile
  login?: DemoLoginNote
}

export interface DemoPerson {
  key: string
  id: string
  email: string
  name: string
}

export interface DemoWorkspace {
  key: string
  id: string
  slug: string
  name: string
}

export interface DemoLogin extends DemoLoginNote {
  email: string
  name: string
}

export interface DemoLink {
  label: string
  url: string
}

export interface DemoSettings {
  password: string
  passwordHash: string
  adminEmail: string | null
  webUrl: string
}

export interface DemoContext {
  app: INestApplicationContext
  settings: DemoSettings
  registry: DemoRegistry
  datesRepository: DemoDatesRepository
  clock: DemoClock
  get: <Service>(token: Type<Service>) => Service
}

export interface DemoScenario {
  name: string
  run: (demo: DemoContext) => Promise<void>
}

export interface DemoSeedOptions {
  isReset: boolean
}

export interface DemoSeedExisting {
  status: 'exists'
}

export interface DemoSeedCreated {
  status: 'created'
  password: string
  registry: DemoRegistry
}

export type DemoSeedResult = DemoSeedCreated | DemoSeedExisting

export interface DemoWindow {
  start: Date
  end: Date
  virtual: Date
}

export type DemoShiftScope = 'workspace' | 'project' | 'task'

export interface DemoShiftTarget {
  table: string
  scope: DemoShiftScope
  scopeColumn: string
  columns: readonly string[]
}

export interface DemoProjectNote {
  key: string
  name: string
  workspace: string
  note: string
}

export interface DemoTaskRef {
  id: string
  number: number
}

export interface DemoProject {
  demo: DemoContext
  workspaceKey: string
  id: string
  key: string
  defaultStatus: string
  statuses: Map<string, string>
  labels: Map<string, string>
  templates: Map<string, string>
  sprints: Map<number, string>
  tasks: Map<string, DemoTaskRef>
  contexts: Map<string, WorkspaceContext>
}

export interface DemoProjectSpec {
  workspaceKey: string
  by: string
  key: string
  name: string
  description: string
}

export interface DemoLabelSpec {
  name: string
  color: StatusColor
}

export interface DemoTemplateSpec {
  name: string
  titlePrefix: string
  description: string
  priority: CreateTaskRequest['priority']
  estimateMinutes?: number
  points?: CreateTaskRequest['points']
  labels: readonly string[]
}

export interface DemoSprintSpec {
  name: string
  goal: string
  startDay: number
  endDay: number
}

export interface DemoTaskFields extends Partial<
  Pick<
    CreateTaskRequest,
    'description' | 'dueDate' | 'estimateMinutes' | 'priority' | 'points'
  >
> {
  assignee?: string
  parent?: string
  labels?: readonly string[]
  status?: string
  sprint?: number
}

export interface DemoTaskChanges extends Partial<
  Pick<
    UpdateTaskRequest,
    'title' | 'description' | 'dueDate' | 'estimateMinutes' | 'priority' | 'points'
  >
> {
  assignee?: string | null
  labels?: readonly string[]
  status?: string
  sprint?: number | null
}

export interface DemoBulkTask extends Omit<
  DemoTaskFields,
  'dueDate' | 'estimateMinutes'
> {
  title: string
  status: string
  dueDay?: number
  estimate?: number
}
