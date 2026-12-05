import { useQuery } from '@tanstack/react-query'
import { workspacesQueryOptions } from '../../workspaces-query'

export function useWorkspaces() {
  return useQuery(workspacesQueryOptions)
}
