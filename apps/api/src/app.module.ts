import { Module } from '@nestjs/common'
import { ConfigModule } from '@common/config'
import { PrismaModule } from '@common/prisma'
import { AuthModule } from '@modules/auth'
import { SessionsModule } from '@modules/sessions'
import { SystemModule } from '@modules/system'
import { UsersModule } from '@modules/users'
import { WorkspacesModule } from '@modules/workspaces'

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    SystemModule,
    UsersModule,
    SessionsModule,
    AuthModule,
    WorkspacesModule,
  ],
})
export class AppModule {}
