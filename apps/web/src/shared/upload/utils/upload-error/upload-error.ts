import type { UploadErrorKind } from '../../types'

export class UploadError extends Error {
  readonly kind: UploadErrorKind

  constructor(kind: UploadErrorKind) {
    super(kind)

    this.kind = kind
  }
}
