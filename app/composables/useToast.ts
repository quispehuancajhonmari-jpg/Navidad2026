/**
 * Tiny toast queue shared by the whole app.
 *
 * Toasts are for confirmations and API failures. Form validation stays inline
 * (under each field) because it must survive while the user fixes the form.
 * The state uses `useState` so the component and the pages always read the
 * same queue; timers only run on the client.
 */

export type ToastVariant = 'success' | 'error' | 'info'

export type ToastItem = {
  id: number
  message: string
  variant: ToastVariant
}

const DEFAULT_DURATION_MS = 5000

let nextId = 0
const timers = new Map<number, ReturnType<typeof setTimeout>>()

export function useToast() {
  const items = useState<ToastItem[]>('app-toasts', () => [])

  function dismiss(id: number): void {
    const timer = timers.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.delete(id)
    }
    items.value = items.value.filter((item) => item.id !== id)
  }

  function show(
    message: string,
    variant: ToastVariant = 'info',
    duration = DEFAULT_DURATION_MS,
  ): number {
    const id = ++nextId
    items.value = [...items.value, { id, message, variant }]

    if (import.meta.client) {
      timers.set(
        id,
        setTimeout(() => dismiss(id), duration),
      )
    }

    return id
  }

  return {
    toasts: items,
    show,
    dismiss,
    success: (message: string) => show(message, 'success'),
    error: (message: string) => show(message, 'error', 7000),
    info: (message: string) => show(message, 'info'),
  }
}
