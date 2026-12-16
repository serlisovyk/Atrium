import type { Command, CommandTranslate } from '../../types'

const WORD_SEPARATOR = /[\s,;]+/

function toWords(text: string) {
  return text.toLowerCase().split(WORD_SEPARATOR).filter(Boolean)
}

export function matchCommands(
  commands: readonly Command[],
  term: string,
  translate: CommandTranslate,
) {
  const termWords = toWords(term)

  return commands.filter(({ id }) => {
    const words = toWords(
      `${translate(`commands.${id}.title`)} ${translate(`commands.${id}.keywords`)}`,
    )

    return termWords.every((termWord) =>
      words.some((word) => word.startsWith(termWord)),
    )
  })
}
