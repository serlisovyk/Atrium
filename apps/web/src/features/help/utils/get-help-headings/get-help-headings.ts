const HEADING_PATTERN = /^#{2,3} +(.+?)(?: +#+)?\s*$/

const FENCE_PATTERN = /^\s*(```|~~~)/

export function getHelpHeadings(text: string) {
  const headings: string[] = []

  let isFenced = false

  for (const line of text.split('\n')) {
    if (FENCE_PATTERN.test(line)) isFenced = !isFenced

    if (isFenced) continue

    const heading = HEADING_PATTERN.exec(line)?.[1]

    if (heading) headings.push(heading)
  }

  return headings
}
