export function errorResponse(status: number, code: string, details?: unknown) {
  return Response.json(
    { error: { code, message: 'An English message', details } },
    { status },
  )
}
