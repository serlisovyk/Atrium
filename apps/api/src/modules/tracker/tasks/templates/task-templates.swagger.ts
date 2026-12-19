import { applyDecorators, HttpStatus } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger'
import { ZodResponse } from 'nestjs-zod'
import { ErrorResponseDto } from '@common/errors'
import {
  ARCHIVED_DESCRIPTION,
  FORBIDDEN_DESCRIPTION,
  KEY_PARAM,
  PROJECT_NOT_FOUND_DESCRIPTION,
  SLUG_PARAM,
  UNAUTHORIZED_DESCRIPTION,
} from '@shared/constants'
import {
  TaskFromTemplateResponseDto,
  TaskTemplateResponseDto,
  TaskTemplatesResponseDto,
} from './task-templates.dto'

const ID_PARAM = {
  name: 'id',
  description: 'The id of the task template.',
} as const

const MANAGER_FORBIDDEN_DESCRIPTION =
  'The caller is a member or a guest of the workspace: only an owner and an admin manage the templates.'

const TEMPLATE_NOT_FOUND_DESCRIPTION = `${PROJECT_NOT_FOUND_DESCRIPTION} Or the project has no task template with this id.`

const NAME_TAKEN_DESCRIPTION =
  'Another template of the project has this name, in any case; `details` is `{ "name": "NAME_TAKEN" }`.'

const LABELS_INVALID_DESCRIPTION =
  'A label id is not a label of the project; `details` is `{ "labelIds": "INVALID" }`.'

export function TaskTemplatesTagDocs() {
  return ApiTags('Task templates')
}

export function TaskTemplatesListDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'List the task templates of a project',
      description:
        'For everyone who can open the project, an archived one too. Ordered by name without regard to case.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The task templates of the project.',
      type: TaskTemplatesResponseDto,
    }),
    ApiBadRequestResponse({
      description: 'The key is not 2 to 5 Latin capital letters.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTemplatesCreateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiOperation({
      summary: 'Add a task template to a project',
      description:
        'For an owner or an admin. The name is trimmed, 1 to 60 characters, unique in the project without regard to case. `titlePrefix` (up to 50 characters) is put before the title of a task made from the template. `priority`, `estimateMinutes` and `points` follow the rules of the same fields of a task. The labels are labels of the project; repeated ids count once.',
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new template.',
      type: TaskTemplateResponseDto,
    }),
    ApiBadRequestResponse({
      description: `A field is missing or not valid; \`details\` maps the field to its code. Or ${LABELS_INVALID_DESCRIPTION}`,
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: MANAGER_FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: PROJECT_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${ARCHIVED_DESCRIPTION} Or ${NAME_TAKEN_DESCRIPTION} Or the project holds the most templates: code \`TASK_TEMPLATES_LIMIT\`.`,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTemplatesUpdateDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Change a task template',
      description:
        'For an owner or an admin; at least one field. `labelIds` replaces the whole set (`[]` removes all). `null` clears `estimateMinutes` and `points`. Tasks already made from the template do not change.',
    }),
    ZodResponse({
      status: HttpStatus.OK,
      description: 'The changed template.',
      type: TaskTemplateResponseDto,
    }),
    ApiBadRequestResponse({
      description: `No field is sent, or a field is not valid; \`details\` maps the field to its code. Or ${LABELS_INVALID_DESCRIPTION}`,
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: MANAGER_FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: TEMPLATE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: `${ARCHIVED_DESCRIPTION} Or ${NAME_TAKEN_DESCRIPTION}`,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTemplatesDeleteDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Delete a task template',
      description:
        'For an owner or an admin. Tasks already made from the template stay as they are.',
    }),
    ApiNoContentResponse({ description: 'The template is deleted.' }),
    ApiBadRequestResponse({
      description: 'The id is not a uuid.',
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: MANAGER_FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: TEMPLATE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
  )
}

export function TaskTemplatesCreateTaskDocs() {
  return applyDecorators(
    ApiBearerAuth(),
    ApiParam(SLUG_PARAM),
    ApiParam(KEY_PARAM),
    ApiParam(ID_PARAM),
    ApiOperation({
      summary: 'Create a task from a template',
      description:
        "For an owner, an admin or a member. The body is the body of a plain task create, but only `title` is required and an absent field is the template's: `description`, `labelIds`, `priority`, `estimateMinutes` and `points` come from the template unless sent (`null` and `[]` count as sent). The title is the `titlePrefix` of the template, a space and the sent `title`. The status, the assignee, the due date, the sprint and the parent come from the request only, as in a plain create. The labels are set right after the task is made, so a task with labels has two history events.",
    }),
    ZodResponse({
      status: HttpStatus.CREATED,
      description: 'The new task.',
      type: TaskFromTemplateResponseDto,
    }),
    ApiBadRequestResponse({
      description: `A field is not valid, or the title with the prefix is over 200 characters (\`details\` is \`{ "title": "TOO_LONG" }\`). Or ${LABELS_INVALID_DESCRIPTION}`,
      type: ErrorResponseDto,
    }),
    ApiUnauthorizedResponse({
      description: UNAUTHORIZED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiForbiddenResponse({
      description: FORBIDDEN_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiNotFoundResponse({
      description: TEMPLATE_NOT_FOUND_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiConflictResponse({
      description: ARCHIVED_DESCRIPTION,
      type: ErrorResponseDto,
    }),
    ApiUnprocessableEntityResponse({
      description:
        'As for a plain task create: the assignee, the parent or the sprint is not allowed, or the template has points and the parent is a task (`NOT_FOR_SUBTASK`); send `points: null` to drop them.',
      type: ErrorResponseDto,
    }),
  )
}
