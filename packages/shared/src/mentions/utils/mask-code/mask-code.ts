import {
  BACKTICK_RUN_PATTERN,
  FENCE_CLOSING_PATTERN,
  FENCE_OPENING_PATTERN,
  LINE_BREAK_PATTERN,
  NON_LINE_BREAK_PATTERN,
} from '@/mentions/constants'

function blank(text: string): string {
  return text.replace(NON_LINE_BREAK_PATTERN, ' ')
}

function maskFencedBlocks(text: string): string {
  let openFence = ''

  return text
    .split(LINE_BREAK_PATTERN)
    .map((line) => {
      if (!openFence) {
        openFence = FENCE_OPENING_PATTERN.exec(line)?.[1] ?? ''

        return openFence ? blank(line) : line
      }

      const closingFence = FENCE_CLOSING_PATTERN.exec(line)?.[1] ?? ''

      const isClosing =
        closingFence.startsWith(openFence[0] ?? '') &&
        closingFence.length >= openFence.length

      if (isClosing) openFence = ''

      return blank(line)
    })
    .join('')
}

function maskInlineCode(text: string): string {
  const runs = [...text.matchAll(BACKTICK_RUN_PATTERN)]

  let masked = text

  for (let index = 0; index < runs.length; index += 1) {
    const opening = runs[index]

    const closing = runs
      .slice(index + 1)
      .find((run) => run[0].length === opening?.[0].length)

    if (!opening || !closing) continue

    const end = closing.index + closing[0].length

    masked =
      masked.slice(0, opening.index) +
      blank(masked.slice(opening.index, end)) +
      masked.slice(end)

    index = runs.indexOf(closing)
  }

  return masked
}

export function maskCode(markdown: string): string {
  return maskInlineCode(maskFencedBlocks(markdown))
}
