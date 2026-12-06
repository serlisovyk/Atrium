import { Controller, Get, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import { RateLimit } from '@common/throttler'
import {
  CurrentUser,
  OptionalAuth,
  OptionalUser,
  Public,
  type AuthUser,
} from '@modules/auth'
import { InviteLinkService } from './invite-link.service'
import { InviteTokenParamsDto } from './invites.dto'
import {
  INVITE_ACCEPT_RATE_LIMIT,
  INVITE_PREVIEW_RATE_LIMIT,
} from './invites.constants'
import {
  InviteLinkAcceptDocs,
  InviteLinkPreviewDocs,
  InvitesTagDocs,
} from './invites.swagger'

@InvitesTagDocs()
@Controller('invites/:token')
export class InviteLinkController {
  constructor(private readonly inviteLinkService: InviteLinkService) {}

  @InviteLinkPreviewDocs()
  @Public()
  @OptionalAuth()
  @RateLimit(INVITE_PREVIEW_RATE_LIMIT)
  @Get()
  preview(
    @OptionalUser() user: AuthUser | undefined,
    @Param() { token }: InviteTokenParamsDto,
  ) {
    return this.inviteLinkService.preview(token, user?.id)
  }

  @InviteLinkAcceptDocs()
  @HttpCode(HttpStatus.OK)
  @RateLimit(INVITE_ACCEPT_RATE_LIMIT)
  @Post('accept')
  accept(@CurrentUser() user: AuthUser, @Param() { token }: InviteTokenParamsDto) {
    return this.inviteLinkService.accept(user.id, token)
  }
}
