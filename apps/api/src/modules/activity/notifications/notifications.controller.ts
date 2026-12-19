import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import { NotificationsService } from './notifications.service'
import { NotificationParamsDto, NotificationsQueryDto } from './notifications.dto'
import {
  NotificationsListDocs,
  NotificationsReadAllDocs,
  NotificationsReadDocs,
  NotificationsTagDocs,
  NotificationsUnreadCountDocs,
} from './notifications.swagger'

@NotificationsTagDocs()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @NotificationsListDocs()
  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: NotificationsQueryDto) {
    return this.notificationsService.list(user.id, query)
  }

  @NotificationsUnreadCountDocs()
  @Get('unread-count')
  countUnread(@CurrentUser() user: AuthUser) {
    return this.notificationsService.getUnreadCount(user.id)
  }

  @NotificationsReadAllDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('read-all')
  readAll(@CurrentUser() user: AuthUser) {
    return this.notificationsService.markAllRead(user.id)
  }

  @NotificationsReadDocs()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post(':id/read')
  read(@CurrentUser() user: AuthUser, @Param() { id }: NotificationParamsDto) {
    return this.notificationsService.markRead(user.id, id)
  }
}
