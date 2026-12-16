/** Resolves VITE_API_URL (default `/api`) into an absolute base URL. */
export function resolveApiBaseUrl(raw: string | undefined = import.meta.env.VITE_API_URL): string {
  const base = raw && raw.trim() !== '' ? raw : '/api'
  return new URL(base, window.location.origin).toString().replace(/\/$/, '')
}
