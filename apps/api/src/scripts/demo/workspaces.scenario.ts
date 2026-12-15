import { WORKSPACE_ROLE } from '@atrium/shared'
import { InvitesService } from '@modules/workspaces/invites'
import { MembersService } from '@modules/workspaces/members'
import { WorkspacesService } from '@modules/workspaces/workspaces'
import {
  createDemoInvite,
  findDemoContext,
  joinWithInvite,
  toInviteUrl,
} from './demo-workspaces.utils'
import {
  DIPLOMA,
  DIPLOMA_KEY,
  DIPLOMA_MEMBER_KEYS,
  EXPIRED_INVITE_SHIFT_DAYS,
  MULTI_USE,
  SHORT_LIVED,
  SINGLE_USE,
  STUDIO_DRAFT,
  STUDIO_FINAL,
  STUDIO_KEY,
  STUDIO_MULTI_USE_KEYS,
} from './workspaces.constants'
import type { DemoContext, DemoScenario } from './demo.types'

const { ADMIN, GUEST, MEMBER } = WORKSPACE_ROLE

async function createStudio(demo: DemoContext): Promise<void> {
  const taras = demo.registry.person('taras')

  const workspacesService = demo.get(WorkspacesService)

  const draft = await workspacesService.create(taras.id, STUDIO_DRAFT)

  const draftContext = await findDemoContext(demo, taras, draft.slug)

  const studio = await workspacesService.update(taras.id, draftContext, STUDIO_FINAL)

  const { id, slug, name } = studio

  demo.registry.addWorkspace({ key: STUDIO_KEY, id, slug, name })
}

async function inviteStudioPeople(demo: DemoContext): Promise<void> {
  const { registry } = demo

  const taras = registry.person('taras')

  const context = await findDemoContext(
    demo,
    taras,
    registry.workspace(STUDIO_KEY).slug,
  )

  const adminInvite = await createDemoInvite(demo, context, taras, ADMIN, SINGLE_USE)

  await joinWithInvite(demo, adminInvite.token, ['olena'])

  const guestInvite = await createDemoInvite(demo, context, taras, GUEST, SINGLE_USE)

  await joinWithInvite(demo, guestInvite.token, ['nadiia'])

  const multiInvite = await createDemoInvite(demo, context, taras, MEMBER, MULTI_USE)

  await joinWithInvite(demo, multiInvite.token, STUDIO_MULTI_USE_KEYS)

  registry.addLink({
    label: 'Multi-use invite to Студія «Зерно» (member)',
    url: toInviteUrl(demo, multiInvite.token),
  })

  const revokedInvite = await createDemoInvite(
    demo,
    context,
    taras,
    MEMBER,
    SINGLE_USE,
  )

  await demo.get(InvitesService).revoke(context, taras.id, revokedInvite.id)

  const expiredInvite = await createDemoInvite(
    demo,
    context,
    taras,
    MEMBER,
    SHORT_LIVED,
  )

  await demo.datesRepository.shiftInviteBack(
    expiredInvite.id,
    EXPIRED_INVITE_SHIFT_DAYS,
  )
}

async function changeStudioRoles(demo: DemoContext): Promise<void> {
  const { registry } = demo

  const taras = registry.person('taras')

  const sofiia = registry.person('sofiia')

  const bohdan = registry.person('bohdan')

  const membersService = demo.get(MembersService)

  const context = await findDemoContext(
    demo,
    taras,
    registry.workspace(STUDIO_KEY).slug,
  )

  await membersService.changeRole(context, taras.id, sofiia.id, { role: ADMIN })

  await membersService.changeRole(context, taras.id, bohdan.id, { role: GUEST })

  await membersService.changeRole(context, taras.id, bohdan.id, { role: MEMBER })
}

async function leaveStudio(demo: DemoContext): Promise<void> {
  const { registry } = demo

  const { slug } = registry.workspace(STUDIO_KEY)

  const olena = registry.person('olena')

  const yurii = registry.person('yurii')

  const kateryna = registry.person('kateryna')

  const membersService = demo.get(MembersService)

  const olenaContext = await findDemoContext(demo, olena, slug)

  await membersService.remove(olenaContext, olena.id, yurii.id)

  const katerynaContext = await findDemoContext(demo, kateryna, slug)

  await membersService.leave(katerynaContext, kateryna.id)
}

async function transferStudio(demo: DemoContext): Promise<void> {
  const { registry } = demo

  const taras = registry.person('taras')

  const olena = registry.person('olena')

  const { slug } = registry.workspace(STUDIO_KEY)

  const tarasContext = await findDemoContext(demo, taras, slug)

  await demo.get(WorkspacesService).transfer(taras.id, tarasContext, {
    userId: olena.id,
  })

  const olenaContext = await findDemoContext(demo, olena, slug)

  const invite = await createDemoInvite(
    demo,
    olenaContext,
    olena,
    MEMBER,
    SINGLE_USE,
  )

  registry.addLink({
    label: 'Single-use invite to Студія «Зерно» (member)',
    url: toInviteUrl(demo, invite.token),
  })
}

async function createDiploma(demo: DemoContext): Promise<void> {
  const { registry } = demo

  const maksym = registry.person('maksym')

  const created = await demo.get(WorkspacesService).create(maksym.id, DIPLOMA)

  const { id, slug, name } = created

  registry.addWorkspace({ key: DIPLOMA_KEY, id, slug, name })

  const context = await findDemoContext(demo, maksym, slug)

  const adminInvite = await createDemoInvite(
    demo,
    context,
    maksym,
    ADMIN,
    SINGLE_USE,
  )

  await joinWithInvite(demo, adminInvite.token, ['taras'])

  const guestInvite = await createDemoInvite(
    demo,
    context,
    maksym,
    GUEST,
    SINGLE_USE,
  )

  await joinWithInvite(demo, guestInvite.token, ['sofiia'])

  const multiInvite = await createDemoInvite(
    demo,
    context,
    maksym,
    MEMBER,
    MULTI_USE,
  )

  const memberKeys = DIPLOMA_MEMBER_KEYS.filter((key) => registry.hasPerson(key))

  await joinWithInvite(demo, multiInvite.token, memberKeys)
}

async function runWorkspaces(demo: DemoContext): Promise<void> {
  await createStudio(demo)

  await inviteStudioPeople(demo)

  await changeStudioRoles(demo)

  await leaveStudio(demo)

  await transferStudio(demo)

  await createDiploma(demo)
}

export const workspacesScenario: DemoScenario = {
  name: 'workspaces',
  run: runWorkspaces,
}
