export const calendarScope =
  'https://www.googleapis.com/auth/calendar.app.created'

interface TokenResponse {
  access_token?: string
  expires_in?: number | string
  error?: string
  scope?: string
}

interface GoogleOAuth {
  initTokenClient(config: {
    client_id: string
    scope: string
    include_granted_scopes: boolean
    callback: (response: TokenResponse) => void
    error_callback: () => void
  }): { requestAccessToken(config: { prompt: string }): void }
}

declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOAuth } }
  }
}

export interface GoogleSession {
  token: string
  account: string
  expiresAt: number
}

let script: Promise<void> | undefined

export function loadGoogleIdentity() {
  if (window.google?.accounts.oauth2) return Promise.resolve()
  script ??= new Promise<void>((resolve, reject) => {
    const element = document.createElement('script')
    element.src = 'https://accounts.google.com/gsi/client'
    element.async = true
    const timeout = window.setTimeout(failed, 12_000)
    function failed() {
      clearTimeout(timeout)
      element.remove()
      script = undefined
      reject(
        new Error(
          'Nie udało się załadować logowania Google. Sprawdź połączenie.',
        ),
      )
    }
    element.onload = () => {
      clearTimeout(timeout)
      if (window.google?.accounts.oauth2) resolve()
      else failed()
    }
    element.onerror = failed
    document.head.append(element)
  })
  return script
}

export function validClientId(value: string) {
  return /^[a-z0-9][a-z0-9-]{10,}\.apps\.googleusercontent\.com$/i.test(value)
}

export function authorizeCalendar(clientId: string): Promise<GoogleSession> {
  const oauth = window.google?.accounts.oauth2
  if (!oauth)
    return Promise.reject(
      new Error('Logowanie Google nie jest jeszcze gotowe.'),
    )
  return new Promise((resolve, reject) => {
    const client = oauth.initTokenClient({
      client_id: clientId,
      scope: `openid ${calendarScope}`,
      include_granted_scopes: false,
      error_callback: () =>
        reject(
          new Error('Nie udało się otworzyć lub dokończyć logowania Google.'),
        ),
      callback: (result) => {
        void (async () => {
          const expires = Number(result.expires_in)
          if (
            result.error ||
            !result.access_token ||
            !result.scope?.split(' ').includes(calendarScope) ||
            !Number.isFinite(expires) ||
            expires <= 0
          ) {
            throw new Error(
              'Google nie przyznało dostępu do kalendarza LifeOS.',
            )
          }
          const response = await fetch(
            'https://openidconnect.googleapis.com/v1/userinfo',
            {
              headers: { Authorization: `Bearer ${result.access_token}` },
              credentials: 'omit',
              cache: 'no-store',
              redirect: 'error',
            },
          )
          const account: { sub?: unknown } = response.ok
            ? await response.json()
            : {}
          if (typeof account.sub !== 'string' || !account.sub)
            throw new Error('Nie udało się potwierdzić konta Google.')
          return {
            token: result.access_token,
            account: account.sub,
            expiresAt: Date.now() + expires * 1000,
          }
        })().then(resolve, reject)
      },
    })
    client.requestAccessToken({ prompt: 'select_account' })
  })
}
