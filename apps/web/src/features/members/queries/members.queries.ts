import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
} from '@tanstack/react-query'
import type { MemberRole, TransferWorkspaceRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { PROJECT_MEMBERS_FIRST_PAGE } from '../constants'
import { membersService } from '../members-service'
import type { ChangeMemberRoleVariables } from '../types'

export function useMembersQuery(slug: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.members(slug),
    queryFn: () => membersService.list(slug),
  })

  return { members: data?.members, isPending, isError, refetch }
}

export function useProjectMembersQuery(
  slug: string,
  key: string,
  query: string | null,
) {
  const {
    data,
    hasNextPage: hasMore,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: API_QUERY_KEYS.projectMembers(slug, key, query ?? ''),
    queryFn: ({ pageParam }) => {
      return membersService.listOfProject(slug, key, query ?? '', pageParam)
    },
    initialPageParam: PROJECT_MEMBERS_FIRST_PAGE,
    getNextPageParam: ({ nextCursor }) => nextCursor ?? undefined,
    placeholderData: keepPreviousData,
    enabled: query !== null,
  })

  const members = data?.pages.flatMap((page) => page.members)

  const loadMore = () => {
    void fetchNextPage()
  }

  return { members, hasMore, loadMore }
}

function useChangeMemberRoleMutation(slug: string) {
  const {
    mutate: changeMemberRole,
    isPending,
    isError,
  } = useMutation({
    mutationFn: ({ userId, role }: ChangeMemberRoleVariables) => {
      return membersService.changeRole(slug, userId, { role })
    },
    meta: { invalidates: [API_QUERY_KEYS.members(slug)] },
  })

  return { changeMemberRole, isPending, isError }
}

function useRemoveMemberMutation(slug: string) {
  const {
    mutate: removeMember,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (userId: string) => membersService.remove(slug, userId),
    meta: { invalidates: [API_QUERY_KEYS.members(slug)] },
  })

  return { removeMember, isPending, isError }
}

export function useMemberActions(slug: string) {
  const changeRoleMutation = useChangeMemberRoleMutation(slug)
  const removeMutation = useRemoveMemberMutation(slug)

  const isFailed = changeRoleMutation.isError || removeMutation.isError

  const changeRole = (userId: string, role: MemberRole) => {
    changeRoleMutation.changeMemberRole({ userId, role })
  }

  const removeMember = (userId: string) => removeMutation.removeMember(userId)

  return { isFailed, changeRole, removeMember }
}

export function useLeaveWorkspaceMutation(slug: string) {
  const {
    mutate: leaveWorkspace,
    isPending,
    isError,
  } = useMutation({
    mutationFn: () => membersService.leave(slug),
    meta: { invalidates: [API_QUERY_KEYS.WORKSPACES] },
  })

  return { leaveWorkspace, isPending, isError }
}

export function useTransferWorkspaceMutation(slug: string) {
  const {
    mutate: transferWorkspace,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (request: TransferWorkspaceRequest) => {
      return membersService.transfer(slug, request)
    },
    meta: {
      invalidates: [API_QUERY_KEYS.WORKSPACES, API_QUERY_KEYS.workspace(slug)],
    },
  })

  return { transferWorkspace, isPending, isError }
}
