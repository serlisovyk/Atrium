import { Injectable, type OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { createPresignedPost } from '@aws-sdk/s3-presigned-post'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { getEnv, type AppEnv } from '@common/config'
import { isObjectUnavailable, toStorageError } from './storage.utils'
import { getStorageConfig } from './storage.config'
import { STORAGE_ACTION, UPLOAD_SIZE_MIN } from './storage.constants'
import type {
  DownloadRequest,
  ObjectCopy,
  ObjectInfo,
  StoredObject,
  UploadForm,
  UploadRequest,
} from './storage.types'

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

  async signUpload(upload: UploadRequest): Promise<UploadForm> {
    const { key, contentType, sizeMax, expiresInSeconds } = upload

    try {
      return await createPresignedPost(this.client, {
        Bucket: this.bucket,
        Key: key,
        Fields: { 'Content-Type': contentType },
        Conditions: [['content-length-range', UPLOAD_SIZE_MIN, sizeMax]],
        Expires: expiresInSeconds,
      })
    } catch (error) {
      throw toStorageError(STORAGE_ACTION.SIGN, error)
    }
  }

  async signDownload(download: DownloadRequest): Promise<string> {
    const {
      key,
      contentType,
      contentDisposition,
      cacheControl,
      signedAt,
      expiresInSeconds,
    } = download

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ResponseContentType: contentType,
      ResponseContentDisposition: contentDisposition,
      ResponseCacheControl: cacheControl,
    })

    try {
      return await getSignedUrl(this.client, command, {
        signingDate: signedAt,
        expiresIn: expiresInSeconds,
      })
    } catch (error) {
      throw toStorageError(STORAGE_ACTION.SIGN, error)
    }
  }

  async findObjectInfo(key: string): Promise<ObjectInfo | null> {
    const command = new HeadObjectCommand({ Bucket: this.bucket, Key: key })

    try {
      const { ContentLength = 0, ETag = '' } = await this.client.send(command)

      return { size: ContentLength, etag: ETag }
    } catch (error) {
      if (isObjectUnavailable(error)) return null

      throw toStorageError(STORAGE_ACTION.HEAD, error)
    }
  }

  async readObjectStart(
    key: string,
    length: number,
    etag: string,
  ): Promise<Uint8Array | null> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Range: `bytes=0-${length - 1}`,
      IfMatch: etag,
    })

    try {
      const object = await this.client.send(command)
      const bytes = await object.Body?.transformToByteArray()

      return bytes ?? new Uint8Array()
    } catch (error) {
      if (isObjectUnavailable(error)) return null

      throw toStorageError(STORAGE_ACTION.READ, error)
    }
  }

  async copyObject(copy: ObjectCopy): Promise<boolean> {
    const { sourceKey, targetKey, etag, contentType } = copy

    const command = new CopyObjectCommand({
      Bucket: this.bucket,
      Key: targetKey,
      CopySource: `${this.bucket}/${sourceKey}`,
      CopySourceIfMatch: etag,
      ContentType: contentType,
      MetadataDirective: 'REPLACE',
    })

    try {
      await this.client.send(command)

      return true
    } catch (error) {
      if (isObjectUnavailable(error)) return false

      throw toStorageError(STORAGE_ACTION.COPY, error)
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

  async removeObjects(keys: readonly string[]): Promise<string[]> {
    if (keys.length === 0) return []

    const command = new DeleteObjectsCommand({
      Bucket: this.bucket,
      Delete: { Objects: keys.map((key) => ({ Key: key })), Quiet: true },
    })

    try {
      const { Errors = [] } = await this.client.send(command)

      return Errors.flatMap(({ Key }) => Key ?? [])
    } catch (error) {
      throw toStorageError(STORAGE_ACTION.REMOVE, error)
    }
  }

  onModuleDestroy(): void {
    this.client.destroy()
  }
}
