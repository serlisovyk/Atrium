export const GITHUB_AUTHORIZATION_URL = 'https://github.com/login/oauth/authorize'

export const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token'

export const GITHUB_USER_URL = 'https://api.github.com/user'

export const GITHUB_EMAILS_URL = 'https://api.github.com/user/emails?per_page=100'

export const GITHUB_SCOPE = ['read:user', 'user:email']

export const GITHUB_HEADERS = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'Atrium',
  'X-GitHub-Api-Version': '2022-11-28',
}
