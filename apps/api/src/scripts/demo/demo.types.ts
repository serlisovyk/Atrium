import type { INestApplicationContext, Type } from '@nestjs/common'
import type { CreateInviteRequest, User } from '@atrium/shared'
import type { DemoDatesRepository } from './demo-dates.repository'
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
