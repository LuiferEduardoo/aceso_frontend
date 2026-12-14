/** Where Google Calendar is managed; the OAuth return is shown there. */
export const GOOGLE_SETTINGS_PATH = '/settings'

/**
 * The backend callback always redirects to `{FRONTEND_URL}/planner/agenda?google=…`
 * (see `GET /planner/google/callback`), so the agenda forwards these params here.
 */
export function isGoogleOAuthReturn(params: URLSearchParams): boolean {
  return params.has('google')
}
