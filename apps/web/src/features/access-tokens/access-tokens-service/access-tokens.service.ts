import {
  accessTokensResponseSchema,
  createAccessTokenResponseSchema,
  type CreateAccessTokenRequest,
  type PageQuery,
} from '@atrium/shared'
import { BaseService, emptyResponseSchema } from '@shared/api'
import { API_ROUTES } from '@shared/config'

class AccessTokensService extends BaseService {
  list(query: PageQuery) {
    return this.get(API_ROUTES.ACCESS_TOKENS, accessTokensResponseSchema, {
      params: query,
    })
  }

  create(request: CreateAccessTokenRequest) {
    return this.post(
      API_ROUTES.ACCESS_TOKENS,
      createAccessTokenResponseSchema,
      request,
    )
  }

  revoke(tokenId: string) {
    return this.delete(API_ROUTES.accessToken(tokenId), emptyResponseSchema)
  }
}

export const accessTokensService = new AccessTokensService()
