import { isAxiosError } from 'axios'

// Re-exported so every call-site imports `toast` from one place instead of
// reaching into `sonner` directly - keeps usage consistent and makes it easy
// to swap the underlying library later if we ever need to.
export { toast } from 'sonner'

/**
 * Pulls the server's error message out of a failed request the same way
 * every dialog/form in the app already did it ad-hoc (`isAxiosError(err) ?
 * err.response?.data?.error?.message : undefined`), with a sensible fallback
 * when the server didn't send a message (network error, unexpected shape).
 */
export function getErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (isAxiosError(err)) {
    const message = (err.response?.data as { error?: { message?: string } } | undefined)?.error?.message
    if (message) return message
  }
  return fallback
}
