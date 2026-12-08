import { useProjectsQuery } from '../../queries'

export function useProjectGroups(slug: string) {
  const { projects, isPending, isError, refetch } = useProjectsQuery(slug)

  const activeProjects = projects?.filter(({ archivedAt }) => archivedAt === null)
  const archivedProjects = projects?.filter(({ archivedAt }) => archivedAt !== null)

  const hasProjects = projects !== undefined && projects.length > 0
  const isEmpty = projects?.length === 0
  const isFailed = isError && projects === undefined

  return {
    activeProjects: activeProjects ?? [],
    archivedProjects: archivedProjects ?? [],
    hasProjects,
    isEmpty,
    isPending,
    isFailed,
    refetch,
  }
}
