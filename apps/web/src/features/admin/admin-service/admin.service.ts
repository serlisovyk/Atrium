import {
  adminJobRunResponseSchema,
  adminJobsResponseSchema,
  adminUserResponseSchema,
  adminUsersResponseSchema,
  passwordResetLinkResponseSchema,
  type BanUserRequest,
} from '@atrium/shared'
import { BaseService } from '@shared/api'
import { API_ROUTES } from '@shared/config'
import type { AdminUsersParams } from '../types'

class AdminService extends BaseService {
  listUsers({ searchTerm, page }: AdminUsersParams) {
    return this.get(API_ROUTES.ADMIN_USERS, adminUsersResponseSchema, {
      params: { searchTerm, page },
    })
  }

  banUser(userId: string, request: BanUserRequest) {
    return this.post(API_ROUTES.banUser(userId), adminUserResponseSchema, request)
  }

  unbanUser(userId: string) {
    return this.post(API_ROUTES.unbanUser(userId), adminUserResponseSchema)
  }

  listJobs() {
    return this.get(API_ROUTES.ADMIN_JOBS, adminJobsResponseSchema)
  }

  runJob(name: string) {
    return this.post(API_ROUTES.adminJobRun(name), adminJobRunResponseSchema)
  }

  createResetLink(userId: string) {
    return this.post(API_ROUTES.resetLink(userId), passwordResetLinkResponseSchema)
  }
}

export const adminService = new AdminService()
