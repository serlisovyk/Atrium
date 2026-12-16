const MS_PER_SECOND = 1000

export function formatDuration(durationMs: number, language: string) {
  const isShort = durationMs < MS_PER_SECOND

  return new Intl.NumberFormat(language, {
    style: 'unit',
    unit: isShort ? 'millisecond' : 'second',
    unitDisplay: 'short',
    maximumFractionDigits: isShort ? 0 : 1,
  }).format(isShort ? durationMs : durationMs / MS_PER_SECOND)
}
