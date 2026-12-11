import { useState } from 'react'
import { TASKS_PAGE_SIZE_DEFAULT } from '@atrium/shared'
import { useLastPageRedirect } from '@shared/hooks'
import { useLabelsQuery } from '@features/labels'
import { useMembersQuery } from '@features/members'
import { useStatusesQuery } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'
import { useTaskListQuery } from '../../queries'
import { toListRows, toTaskListRequest } from '../../utils'
import { useTaskListSearch } from '../use-task-list-search'

export function useTaskList(projectKey: string) {
  const { slug } = useWorkspace()

  const { search, change } = useTaskListSearch()

  const [now] = useState(() => new Date())

  const request = toTaskListRequest(search, now)

  const listQuery = useTaskListQuery(slug, projectKey, request)
  const { statuses, refetch: refetchStatuses } = useStatusesQuery(slug, projectKey)
  const { members, refetch: refetchMembers } = useMembersQuery(slug)
  const { labels, refetch: refetchLabels } = useLabelsQuery(slug, projectKey)

  const { tasks, isSettled, refetch: refetchList } = listQuery

  const { page } = request

  const total = listQuery.total ?? 0
  const pageCount = Math.ceil(total / TASKS_PAGE_SIZE_DEFAULT)

  const isFailed = listQuery.isError && tasks === undefined
  const isPending = !isFailed && tasks === undefined

  const isFiltered = [
    search.statusId,
    search.assignee,
    search.labelId,
    search.priority,
    search.deadline,
    search.search,
  ].some((value) => value !== undefined)

  const rows = toListRows(
    tasks ?? [],
    statuses ?? [],
    members ?? [],
    labels ?? [],
    now,
  )

  const changePage = (nextPage: number) => {
    change({ page: nextPage === 1 ? undefined : nextPage })
  }

  const replacePage = (nextPage: number) => {
    change({ page: nextPage === 1 ? undefined : nextPage }, true)
  }

  const refetch = () => {
    void refetchList()
    void refetchStatuses()
    void refetchMembers()
    void refetchLabels()
  }

  useLastPageRedirect({ page, pageCount, isSettled, replacePage })

  return {
    rows,
    total,
    page,
    pageCount,
    isFiltered,
    isPending,
    isFailed,
    changePage,
    refetch,
  }
}
