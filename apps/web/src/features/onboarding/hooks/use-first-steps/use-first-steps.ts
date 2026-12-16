import { useInvitesQuery } from '@features/invites'
import { useMembersQuery } from '@features/members'
import { useProjectsQuery } from '@features/projects'
import { MANAGER_ROLES, useWorkspace } from '@features/workspaces'

export function useFirstSteps() {
  const { slug, role } = useWorkspace()

  const isManager = MANAGER_ROLES.includes(role)

  const projectsQuery = useProjectsQuery(slug)
  const membersQuery = useMembersQuery(slug)
  const invitesQuery = useInvitesQuery(slug, isManager)

  const projects = projectsQuery.projects ?? []

  const isLoading =
    projectsQuery.isPending ||
    membersQuery.isPending ||
    (isManager && invitesQuery.isPending)

  const isFailed =
    projectsQuery.isError ||
    membersQuery.isError ||
    (isManager && invitesQuery.isError)

  const hasInvites = (invitesQuery.invites?.length ?? 0) > 0
  const hasOtherMembers = (membersQuery.members?.length ?? 0) > 1

  const steps = {
    project: projects.length > 0,
    task: projects.some(({ taskCount }) => taskCount > 0),
    invite: hasOtherMembers || hasInvites,
  }

  const isDone = steps.project && steps.task && steps.invite

  const isVisible = !isLoading && !isFailed && !isDone

  return { isVisible, steps, firstProjectKey: projects[0]?.key }
}
