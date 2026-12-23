import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { LoggerModule as NestLoggerModule } from 'nestjs-pino'
import { getEnv, type AppEnv } from '@common/config'
import { getLoggerConfig } from './logger.config'

@Module({
  imports: [
    NestLoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppEnv, true>) =>
        getLoggerConfig(
          getEnv(configService, 'app.logLevel'),
          getEnv(configService, 'app.isProduction'),
        ),
    }),
  ],
})
export class LoggerModule {}
