export interface AuditListRequest {
  page: number
  pageSize?: number
  q?: string
  type?: string
  actorId?: string
  from?: string
  to?: string
}
