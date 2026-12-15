import { randomUUID } from 'node:crypto'
import { AccountService } from '@modules/identity/account'
import { AdminService, toResetUrl } from '@modules/identity/admin'
import { PasswordResetService } from '@modules/identity/password-reset'
import { createDemoPerson } from './demo-people.utils'
import { DEMO_ADMIN_HINT } from './demo.constants'
import {
  ADMIN_LOGIN_NOTE,
  ADMIN_NAME,
  BAN_REASON,
  TEMPORARY_BAN_REASON,
  BANNED_SPEC,
  COLLEAGUE_SPECS,
  PENDING_RESET_SPEC,
  STORY_SPECS,
  UNBANNED_SPEC,
  USED_RESET_SPEC,
} from './identity.constants'
import type {
  DemoContext,
  DemoPerson,
  DemoPersonSpec,
  DemoScenario,
} from './demo.types'

async function createPeople(
  demo: DemoContext,
  specs: readonly DemoPersonSpec[],
): Promise<void> {
  for (const spec of specs) {
    await createDemoPerson(demo, spec)
  }
}

async function createAdmin(demo: DemoContext): Promise<DemoPerson | null> {
  const { adminEmail } = demo.settings

  if (adminEmail === null) {
    demo.registry.addHint(DEMO_ADMIN_HINT)

    return null
  }

  return createDemoPerson(demo, {
    key: 'admin',
    email: adminEmail,
    name: ADMIN_NAME,
    login: ADMIN_LOGIN_NOTE,
  })
}

async function recordAccountEvents(demo: DemoContext): Promise<void> {
  const { registry, settings } = demo

  const accountService = demo.get(AccountService)

  const taras = registry.person('taras')

  const olena = registry.person('olena')

  await accountService.changePassword(taras.id, randomUUID(), {
    currentPassword: settings.password,
    newPassword: settings.password,
  })

  await accountService.logOutAll(olena.id)
}

async function runAdminScenarios(
  demo: DemoContext,
  admin: DemoPerson,
): Promise<void> {
  const { registry, settings } = demo

  const adminService = demo.get(AdminService)

  const passwordResetService = demo.get(PasswordResetService)

  const banned = await createDemoPerson(demo, BANNED_SPEC)

  await adminService.banUser(admin.id, banned.id, { reason: BAN_REASON })

  const unbanned = await createDemoPerson(demo, UNBANNED_SPEC)

  await adminService.banUser(admin.id, unbanned.id, { reason: TEMPORARY_BAN_REASON })

  await adminService.unbanUser(admin.id, unbanned.id)

  const pending = await createDemoPerson(demo, PENDING_RESET_SPEC)

  const pendingLink = await adminService.createResetLink(admin.id, pending.id)

  registry.addLink({
    label: `Password reset link of ${pending.name}`,
    url: toResetUrl(settings.webUrl, pendingLink.token),
  })

  const used = await createDemoPerson(demo, USED_RESET_SPEC)

  const usedLink = await adminService.createResetLink(admin.id, used.id)

  await passwordResetService.resetPassword(usedLink.token, settings.password)
}

async function runIdentity(demo: DemoContext): Promise<void> {
  const admin = await createAdmin(demo)

  await createPeople(demo, COLLEAGUE_SPECS)

  await createPeople(demo, STORY_SPECS)

  await recordAccountEvents(demo)

  if (!admin) return

  await runAdminScenarios(demo, admin)
}

export const identityScenario: DemoScenario = { name: 'identity', run: runIdentity }
