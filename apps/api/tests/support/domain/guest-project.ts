import { PROJECT_KEY } from '@tests/support/constants'
import { db } from '@tests/support/fake-prisma'
import { addProject } from '@tests/support/seed/projects'
import { seedTeam } from '@tests/support/seed/workspaces'

export function seedProject() {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY, { name: 'Website' })

  return { teamId, users, project }
}

export function guestRows() {
  return db.projectGuests.length
}
