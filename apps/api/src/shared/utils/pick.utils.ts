export function pickSent<Value>(sent: Value | undefined, fallback: Value): Value {
  if (sent === undefined) return fallback

  return sent
}
