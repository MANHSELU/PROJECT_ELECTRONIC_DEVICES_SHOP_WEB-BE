const MAX_FAILED = 5
const WINDOW_MS = 10 * 60 * 1000

interface FailedLogin {
  count: number
  firstTime: number
}

const failedLogins = new Map<string, FailedLogin>()

function removeIfWindowPassed(email: string): void {
  const failed = failedLogins.get(email)
  if (failed !== undefined && Date.now() - failed.firstTime > WINDOW_MS) {
    failedLogins.delete(email)
  }
}

export function isBlocked(email: string): boolean {
  removeIfWindowPassed(email)
  const failed = failedLogins.get(email)
  if (failed === undefined) {
    return false
  }
  return failed.count >= MAX_FAILED
}

export function recordFailure(email: string): void {
  removeIfWindowPassed(email)
  const failed = failedLogins.get(email)
  if (failed === undefined) {
    failedLogins.set(email, { count: 1, firstTime: Date.now() })
    return
  }
  failed.count = failed.count + 1
}

export function clearFailures(email: string): void {
  failedLogins.delete(email)
}
