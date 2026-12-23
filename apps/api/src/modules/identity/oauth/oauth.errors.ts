export class OAuthStateError extends Error {
  override readonly name = 'OAuthStateError'
}

export class OAuthRequestError extends Error {
  override readonly name = 'OAuthRequestError'
}
