import { createZodDto } from 'nestjs-zod'
import {
  createLabelRequestSchema,
  labelParamsSchema,
  labelResponseSchema,
  labelsResponseSchema,
  projectParamsSchema,
  updateLabelRequestSchema,
} from '@atrium/shared'

export class LabelsParamsDto extends createZodDto(projectParamsSchema) {}

export class LabelParamsDto extends createZodDto(labelParamsSchema) {}

export class CreateLabelRequestDto extends createZodDto(createLabelRequestSchema) {}

export class UpdateLabelRequestDto extends createZodDto(updateLabelRequestSchema) {}

export class LabelResponseDto extends createZodDto(labelResponseSchema) {}

export class LabelsResponseDto extends createZodDto(labelsResponseSchema) {}
