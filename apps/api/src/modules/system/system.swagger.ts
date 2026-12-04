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
        'A public endpoint that confirms the process answers and the database runs `SELECT 1`.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The API and its database are up.',
      type: SystemHealthResponseDto,
    }),
    ApiServiceUnavailableResponse({
      description: 'The database is down.',
      type: ErrorResponseDto,
    }),
  )
}
