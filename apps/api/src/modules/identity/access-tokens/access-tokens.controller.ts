import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import { AccessTokensService } from './access-tokens.service'
import {
  AccessTokenParamsDto,
  AccessTokensQueryDto,
  CreateAccessTokenRequestDto,
} from './access-tokens.dto'
import {
  AccessTokensCreateDocs,
  AccessTokensListDocs,
  AccessTokensRevokeDocs,
  AccessTokensTagDocs,
} from './access-tokens.swagger'
import { ACCESS_TOKENS_SEGMENT } from './access-tokens.constants'

@AccessTokensTagDocs()
@Controller(ACCESS_TOKENS_SEGMENT)
export class AccessTokensController {
  constructor(private readonly accessTokensService: AccessTokensService) {}

  @AccessTokensCreateDocs()
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateAccessTokenRequestDto) {
    return this.accessTokensService.create(user.id, body)
  }

  @AccessTokensListDocs()
  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: AccessTokensQueryDto) {
    return this.accessTokensService.list(user.id, query)
  }

  @AccessTokensRevokeDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Delete(':id')
  async revoke(
    @CurrentUser() user: AuthUser,
    @Param() { id }: AccessTokenParamsDto,
  ) {
    await this.accessTokensService.revoke(user.id, id)
  }
}
