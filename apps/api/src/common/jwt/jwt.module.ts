import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtModule as NestJwtModule } from '@nestjs/jwt'
import { getEnv, type AppEnv } from '@common/config'
import { getJwtConfig } from './jwt.config'

const AccessTokenJwtModule = NestJwtModule.registerAsync({
  inject: [ConfigService],
  useFactory: (configService: ConfigService<AppEnv, true>) => {
    return getJwtConfig(getEnv(configService, 'auth.jwtAccessSecret'))
  },
})

@Module({
  imports: [AccessTokenJwtModule],
  exports: [AccessTokenJwtModule],
})
export class JwtModule {}
