/**
 * Promise-based confirmation dialog.
 *
 * Replaces `window.confirm()`: the browser dialog cannot be styled, cannot
 * explain the consequences with a list, and blocks the event loop.
 *
 * Usage (inside `<script setup>`):
 *   const confirm = useConfirm()
 *   if (!(await confirm.ask({ title: 'Eliminar evento', ... }))) return
 *
 * `AppConfirmDialog` is mounted once in `app.vue` and renders this state.
 */

export type ConfirmTone = 'danger' | 'primary'

export type ConfirmOptions = {
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: ConfirmTone
}

export type ConfirmState = ConfirmOptions & {
  open: boolean
}

const CLOSED_STATE: ConfirmState = {
  open: false,
  title: '',
  tone: 'danger',
  confirmLabel: 'Confirmar',
  cancelLabel: 'Cancelar',
}

/**
 * Only one dialog can be open at a time. The resolver lives at module scope
 * because the dialog is a singleton; it is only touched from client actions.
 */
let resolveCurrent: ((value: boolean) => void) | null = null

export function useConfirm() {
  const state = useState<ConfirmState>('app-confirm-dialog', () => ({ ...CLOSED_STATE }))

  function ask(options: ConfirmOptions): Promise<boolean> {
    // A second call while a dialog is open cancels the previous one so its
    // caller never stays awaiting forever.
    resolveCurrent?.(false)

    return new Promise<boolean>((resolve) => {
      resolveCurrent = resolve
      state.value = {
        ...CLOSED_STATE,
        ...options,
        open: true,
      }
    })
  }

  function answer(value: boolean): void {
    if (!state.value.open) return
    state.value = { ...state.value, open: false }
    const resolve = resolveCurrent
    resolveCurrent = null
    resolve?.(value)
  }

  return { state, ask, answer }
}
