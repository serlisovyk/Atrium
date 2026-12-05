export function joinIds(...ids: (string | false | undefined)[]) {
  const joined = ids.filter(Boolean).join(' ')

  return joined || undefined
}
