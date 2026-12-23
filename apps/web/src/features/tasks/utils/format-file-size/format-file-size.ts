import { ATTACHMENT_SIZE_UNITS } from '../../constants'

export function formatFileSize(bytes: number, language: string) {
  const match = ATTACHMENT_SIZE_UNITS.find((size) => bytes >= size.bytes)

  const formatter = new Intl.NumberFormat(language, {
    style: 'unit',
    unit: match?.unit ?? 'byte',
    maximumFractionDigits: 1,
  })

  return formatter.format(match ? bytes / match.bytes : bytes)
}
