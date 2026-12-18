import { Module, type DynamicModule } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { LoggerModule as NestLoggerModule } from 'nestjs-pino'
import { getEnv, type AppEnv } from '@common/config'
import { getLoggerConfig } from './logger.config'
import { LOG_STREAM } from './logger.constants'
import type { LogDestination, LogPaths } from './logger.types'

@Module({})
export class LoggerModule {
  static forRoot(paths: LogPaths): DynamicModule {
    return {
      module: LoggerModule,
      imports: [
        NestLoggerModule.forRootAsync({
          inject: [ConfigService, LOG_STREAM],
          providers: [{ provide: LOG_STREAM, useValue: null }],
          useFactory: (
            configService: ConfigService<AppEnv, true>,
            destination: LogDestination,
          ) =>
            getLoggerConfig(
              getEnv(configService, 'app.logLevel'),
              getEnv(configService, 'app.isProduction'),
              destination,
              paths,
            ),
        }),
      ],
    }
  }
}
