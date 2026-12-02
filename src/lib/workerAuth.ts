/**
 * Constant-time comparison for the notification worker shared secret.
 *
 * The worker endpoint is invoked server-to-server (scheduler / cron) and is
 * gated only by this secret, so the comparison must not short-circuit on the
 * first differing byte. Returns false when no expected secret is configured
 * (fail closed) or when the presented value is missing/not a string.
 */
export function verifyWorkerSecret(
  provided: string | null | undefined,
  expected: string | null | undefined,
): boolean {
  if (!expected || typeof provided !== 'string') return false
  const a = provided
  const b = expected
  let diff = a.length ^ b.length
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  }
  return diff === 0
}