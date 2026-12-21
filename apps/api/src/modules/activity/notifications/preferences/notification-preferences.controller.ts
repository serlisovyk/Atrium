import { Body, Controller, Get, Put } from '@nestjs/common'
import { CurrentUser, type AuthUser } from '@modules/identity/auth'
import { NotificationPreferencesService } from './notification-preferences.service'
import { UpdateNotificationPreferencesRequestDto } from './notification-preferences.dto'
import {
  NotificationPreferencesListDocs,
  NotificationPreferencesReplaceDocs,
  NotificationPreferencesTagDocs,
} from './notification-preferences.swagger'

@NotificationPreferencesTagDocs()
@Controller('account/notification-preferences')
export class NotificationPreferencesController {
  constructor(
    private readonly notificationPreferencesService: NotificationPreferencesService,
  ) {}

  @NotificationPreferencesListDocs()
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.notificationPreferencesService.list(user.id)
  }

  @NotificationPreferencesReplaceDocs()
  @Put()
  replace(
    @CurrentUser() user: AuthUser,
    @Body() body: UpdateNotificationPreferencesRequestDto,
  ) {
    return this.notificationPreferencesService.replace(user.id, body)
  }
}
