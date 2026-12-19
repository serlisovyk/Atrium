export interface AuditListRequest {
  page: number
  pageSize?: number
  searchTerm?: string
  type?: string
  actorId?: string
  from?: string
  to?: string
}
