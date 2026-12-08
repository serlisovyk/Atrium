import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import { SystemHealthResponseDto, SystemHelloResponseDto } from './system.dto'

export function SystemTagDocs() {
  return ApiTags('System')
}

export function SystemHelloDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Welcome of the API',
      description: 'A public endpoint that welcomes the caller and names the API.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The welcome message.',
      type: SystemHelloResponseDto,
    }),
  )
}

export function SystemHealthDocs() {
  return applyDecorators(
    ApiOperation({
      summary: 'Health check',
      description:
        'A public endpoint that confirms the process answers and the database and Redis answer: `SELECT 1` and `PING`.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The API, its database and Redis are up.',
      type: SystemHealthResponseDto,
    }),
    ApiServiceUnavailableResponse({
      description: 'The database or Redis is down.',
      type: ErrorResponseDto,
    }),
  )
}
