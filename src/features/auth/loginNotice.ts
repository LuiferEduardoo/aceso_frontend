/**
 * One-shot message for the next login screen ("password updated, sign in again").
 *
 * Kept in memory instead of router state because signing out from a protected page races the
 * `ProtectedRoute` redirect to /login (which carries its own state); whichever navigation wins,
 * the login page still finds the notice here. Memory only: a reload drops it, as it should.
 */
let pending: string | null = null

export const loginNotice = {
  set(message: string): void {
    pending = message
  },
  /** Returns the pending notice once and clears it. */
  take(): string | null {
    const message = pending
    pending = null
    return message
  },
}
