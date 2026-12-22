const UPLOAD_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/files(?:\/[^/]+\/confirm)?$/

const FILE = {
  id: '0195d6c0-0000-7000-8000-000000000001',
  purpose: 'workspace_icon',
  name: 'logo.png',
  mime: 'image/png',
  size: 3,
  createdAt: '2026-12-22T10:00:00.000Z',
}

export function answerUpload(request: Request) {
  const { pathname } = new URL(request.url)

  if (!UPLOAD_PATH_PATTERN.test(pathname)) return

  if (pathname.endsWith('/confirm')) {
    return Response.json({ file: { ...FILE, status: 'ready' } })
  }

  return Response.json({
    file: { ...FILE, status: 'pending' },
    upload: { url: 'http://storage.test/atrium', fields: { key: 'tmp/x' } },
  })
}
