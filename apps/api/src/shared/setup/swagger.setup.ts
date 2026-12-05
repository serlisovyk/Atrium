import type { INestApplication } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { cleanupOpenApiDoc } from 'nestjs-zod'
import {
  API_NAME,
  API_VERSION,
  OPENAPI_DOCUMENT_PATH,
  SWAGGER_DOCS_PATH,
} from '@shared/constants'

function buildSwaggerDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle(API_NAME)
    .setVersion(API_VERSION)
    .addBearerAuth()
    .build()

  const document = SwaggerModule.createDocument(app, config)

  return cleanupOpenApiDoc(document)
}

export function setupSwagger(app: INestApplication): void {
  const document = buildSwaggerDocument(app)

  SwaggerModule.setup(SWAGGER_DOCS_PATH, app, document, {
    customSiteTitle: API_NAME,
    jsonDocumentUrl: OPENAPI_DOCUMENT_PATH,
    raw: ['json'],
  })
}
