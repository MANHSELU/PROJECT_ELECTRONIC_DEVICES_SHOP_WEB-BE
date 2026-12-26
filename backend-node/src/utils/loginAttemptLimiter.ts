const MAX_FAILED = 5
const WINDOW_MS = 10 * 60 * 1000

interface FailedLogin {
  count: number
  firstTime: number
}

const failedLogins = new Map<string, FailedLogin>()

function toKey(email: string): string {
  return email.trim().toLowerCase()
}

function removeIfWindowPassed(email: string): void {
  const failed = failedLogins.get(toKey(email))
  if (failed !== undefined && Date.now() - failed.firstTime > WINDOW_MS) {
    failedLogins.delete(toKey(email))
  }
}

export function isBlocked(email: string): boolean {
  removeIfWindowPassed(email)
  const failed = failedLogins.get(toKey(email))
  if (failed === undefined) {
    return false
  }
  return failed.count >= MAX_FAILED
}

export function recordFailure(email: string): void {
  removeIfWindowPassed(email)
  const failed = failedLogins.get(toKey(email))
  if (failed === undefined) {
    failedLogins.set(toKey(email), { count: 1, firstTime: Date.now() })
    return
  }
  failed.count = failed.count + 1
}

export function clearFailures(email: string): void {
  failedLogins.delete(toKey(email))
}
