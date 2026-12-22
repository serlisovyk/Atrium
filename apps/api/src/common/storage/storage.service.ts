import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { getEnv, type AppEnv } from '@common/config'
import { toStorageError } from './storage.utils'
import { getStorageConfig } from './storage.config'
import { STORAGE_ACTION } from './storage.constants'
import type { StoredObject } from './storage.types'

@Injectable()
export class StorageService implements OnModuleDestroy {
  private readonly client: S3Client
  private readonly bucket: string

  constructor(configService: ConfigService<AppEnv, true>) {
    this.client = new S3Client(getStorageConfig(configService))
    this.bucket = getEnv(configService, 'storage.bucket')
  }

  async putObject(
    key: string,
    body: Uint8Array,
    contentType: string,
  ): Promise<void> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    })

    try {
      await this.client.send(command)
    } catch (error) {
      throw toStorageError(STORAGE_ACTION.PUT, error)
    }
  }

  async readObject(key: string): Promise<StoredObject | null> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: key })

    try {
      const object = await this.client.send(command)
      const bytes = await object.Body?.transformToByteArray()

      return {
        body: bytes ?? new Uint8Array(),
        contentType: object.ContentType,
      }
    } catch (error) {
      if (error instanceof NoSuchKey) return null

      throw toStorageError(STORAGE_ACTION.READ, error)
    }
  }

  async removeObject(key: string): Promise<void> {
    const command = new DeleteObjectCommand({ Bucket: this.bucket, Key: key })

    try {
      await this.client.send(command)
    } catch (error) {
      throw toStorageError(STORAGE_ACTION.REMOVE, error)
    }
  }

  onModuleDestroy(): void {
    this.client.destroy()
  }
}
