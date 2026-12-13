/**
 * Normalises the many shapes an ofetch/H3 error can take into one message.
 *
 * The server sends `statusMessage` for user-facing errors and may nest a
 * `message` inside `data` when the payload is a validation envelope. Error
 * alerts and toasts use this helper so a page never shows "Invalid payload"
 * when the API already explained what happened.
 */

type ApiErrorShape = {
  data?: {
    message?: unknown
    statusMessage?: unknown
    data?: { message?: unknown }
  }
  statusMessage?: unknown
  message?: unknown
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : undefined
}

export function apiErrorMessage(error: unknown, fallback: string): string {
  const candidate = error as ApiErrorShape | null
  return (
    text(candidate?.data?.data?.message) ??
    text(candidate?.data?.message) ??
    text(candidate?.data?.statusMessage) ??
    text(candidate?.statusMessage) ??
    text(candidate?.message) ??
    fallback
  )
}
