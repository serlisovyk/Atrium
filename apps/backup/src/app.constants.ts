import { NestApplicationContextOptions } from '@nestjs/common/interfaces/nest-application-context-options.interface'

export const APP_OPTIONS = Object.assign(new NestApplicationContextOptions(), {
  bufferLogs: true,
  abortOnError: false,
})
