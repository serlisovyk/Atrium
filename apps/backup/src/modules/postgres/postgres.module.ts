import { Module } from '@nestjs/common'
import { CommandService } from './command.service'
import { PostgresService } from './postgres.service'
import { checkClientVersion } from './postgres.utils'
import { PG_CLIENT_CHECK } from './postgres.constants'

@Module({
  providers: [
    CommandService,
    PostgresService,
    {
      provide: PG_CLIENT_CHECK,
      inject: [PostgresService],
      useFactory: checkClientVersion,
    },
  ],
  exports: [PostgresService],
})
export class PostgresModule {}
