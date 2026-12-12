import { useLabelsQuery } from '@features/labels'
import { useWorkspace } from '@features/workspaces'
import { getSprintOptions } from '../../utils'
import { useTaskOptions } from '../use-task-options'
import { useTaskSprints } from '../use-task-sprints'

export function useCreateTaskOptions(projectKey: string, hasSprints: boolean) {
  const { slug } = useWorkspace()

  const options = useTaskOptions(projectKey)

  const sprintsQuery = useTaskSprints(projectKey, hasSprints)

  const labelsQuery = useLabelsQuery(slug, projectKey)

  const { labels, isError, refetch: refetchLabels } = labelsQuery

  const isLabelsFailed = isError && labels === undefined

  const isPending =
    options.isPending ||
    sprintsQuery.isPending ||
    (!isLabelsFailed && labels === undefined)

  const isFailed = options.isFailed || sprintsQuery.isFailed || isLabelsFailed

  const refetch = () => {
    options.refetch()
    sprintsQuery.refetch()
    void refetchLabels()
  }

  const sprintOptions = hasSprints
    ? getSprintOptions(sprintsQuery.sprints, null)
    : undefined

  return {
    statuses: options.statuses,
    assignees: options.assignees,
    labels: labels ?? [],
    sprintOptions,
    isPending,
    isFailed,
    refetch,
  }
}
