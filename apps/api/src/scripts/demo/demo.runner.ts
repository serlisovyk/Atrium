import type { INestApplicationContext, Type } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { hash } from 'argon2'
import { UsersService } from '@modules/identity/users'
import { WorkspacesService } from '@modules/workspaces/workspaces'
import { getEnv, type AppEnv } from '@common/config'
import { PrismaService } from '@common/prisma'
import { DemoDatesRepository } from './demo-dates.repository'
import { toDemoAdminEmail } from './demo.utils'
import { DEMO_SCENARIOS } from './demo-scenarios.constants'
import {
  DEMO_EMAIL_DOMAIN,
  DEMO_PRODUCTION_MESSAGE,
  DEMO_SLUG_PREFIX,
} from './demo.constants'
import type {
  DemoContext,
  DemoSeedOptions,
  DemoSeedResult,
  DemoSettings,
} from './demo.types'
import { DemoClock } from './demo.clock'
import { DemoRegistry } from './demo.registry'

async function readSettings(app: INestApplicationContext): Promise<DemoSettings> {
  const configService = app.get<ConfigService<AppEnv, true>>(ConfigService)

  const password = getEnv(configService, 'demo.password')

  const passwordHash = await hash(password)

  const adminEmail = toDemoAdminEmail(getEnv(configService, 'auth.adminEmail'))

  const webUrl = getEnv(configService, 'app.webUrl')

  return { password, passwordHash, adminEmail, webUrl }
}

async function deleteDemoData(app: INestApplicationContext): Promise<void> {
  await app
    .get(WorkspacesService, { strict: false })
    .deleteBySlugPrefix(DEMO_SLUG_PREFIX)

  await app
    .get(UsersService, { strict: false })
    .deleteByEmailSuffix(DEMO_EMAIL_DOMAIN)
}

async function createContext(
  app: INestApplicationContext,
  registry: DemoRegistry,
): Promise<DemoContext> {
  const settings = await readSettings(app)

  const datesRepository = new DemoDatesRepository(
    app.get(PrismaService, { strict: false }),
  )

  const get = <Service>(token: Type<Service>) => app.get(token, { strict: false })

  const clock = new DemoClock()

  return { app, settings, registry, datesRepository, clock, get }
}

export async function runDemoSeed(
  app: INestApplicationContext,
  options: DemoSeedOptions,
): Promise<DemoSeedResult> {
  const configService = app.get<ConfigService<AppEnv, true>>(ConfigService)

  if (getEnv(configService, 'app.isProduction')) {
    throw new Error(DEMO_PRODUCTION_MESSAGE)
  }

  const registry = new DemoRegistry()

  const existing = await app
    .get(UsersService, { strict: false })
    .countByEmailSuffix(DEMO_EMAIL_DOMAIN)

  if (existing > 0 && !options.isReset) {
    return { status: 'exists' }
  }

  if (options.isReset) await deleteDemoData(app)

  const demo = await createContext(app, registry)

  for (const scenario of DEMO_SCENARIOS) {
    await scenario.run(demo)
  }

  return { status: 'created', password: demo.settings.password, registry }
}
