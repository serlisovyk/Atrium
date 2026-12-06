import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MemberRole, TransferWorkspaceRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { membersService } from '../members-service'
import type { ChangeMemberRoleVariables } from '../types'

export function useMembersQuery(slug: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.members(slug),
    queryFn: () => membersService.list(slug),
  })

  return { members: data?.members, isPending, isError, refetch }
}

function useChangeMemberRoleMutation(slug: string) {
  const queryClient = useQueryClient()

  const {
    mutate: changeMemberRole,
    isPending,
    isError,
  } = useMutation({
    mutationFn: ({ userId, role }: ChangeMemberRoleVariables) => {
      return membersService.changeRole(slug, userId, { role })
    },
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.members(slug),
      })
    },
  })

  return { changeMemberRole, isPending, isError }
}

function useRemoveMemberMutation(slug: string) {
  const queryClient = useQueryClient()

  const {
    mutate: removeMember,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (userId: string) => membersService.remove(slug, userId),
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.members(slug),
      })
    },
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
  const queryClient = useQueryClient()

  const {
    mutate: leaveWorkspace,
    isPending,
    isError,
  } = useMutation({
    mutationFn: () => membersService.leave(slug),
    onSuccess: () => {
      return queryClient.invalidateQueries({
        queryKey: API_QUERY_KEYS.WORKSPACES,
      })
    },
  })

  return { leaveWorkspace, isPending, isError }
}

export function useTransferWorkspaceMutation(slug: string) {
  const queryClient = useQueryClient()

  const {
    mutate: transferWorkspace,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (request: TransferWorkspaceRequest) => {
      return membersService.transfer(slug, request)
    },
    onSuccess: () => {
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: API_QUERY_KEYS.WORKSPACES }),
        queryClient.invalidateQueries({
          queryKey: API_QUERY_KEYS.members(slug),
        }),
      ])
    },
  })

  return { transferWorkspace, isPending, isError }
}
