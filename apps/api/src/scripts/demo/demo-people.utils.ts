import { UsersService } from '@modules/identity/users'
import type { DemoContext, DemoPerson, DemoPersonSpec } from './demo.types'

export async function createDemoPerson(
  demo: DemoContext,
  spec: DemoPersonSpec,
): Promise<DemoPerson> {
  const { settings, registry } = demo
  const { key, email, name, profile, login } = spec

  const usersService = demo.get(UsersService)

  const user = await usersService.create({
    email,
    name,
    passwordHash: settings.passwordHash,
  })

  if (profile) await usersService.update(user.id, profile)

  const person: DemoPerson = { key, id: user.id, email, name }

  registry.addPerson(person, login)

  return person
}
