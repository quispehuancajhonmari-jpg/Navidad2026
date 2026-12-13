import { computed, ref } from 'vue'

/** Detalle de validación devuelto por el servidor (`data.issues`). */
export type ValidationIssue = {
  path: string
  message: string
}

/** Etiquetas legibles de los campos más habituales de la API. */
const FIELD_LABELS: Record<string, string> = {
  username: 'Usuario',
  displayName: 'Nombre',
  password: 'Contraseña',
  familyId: 'Familia',
  accountType: 'Tipo de cuenta',
  name: 'Nombre',
  year: 'Año',
  eventDate: 'Fecha del evento',
  budget: 'Presupuesto',
  status: 'Estado',
  userId: 'Participante',
  genderCategory: 'Género',
  idempotencyKey: 'Clave de idempotencia',
}

/** Etiqueta legible de un campo (`items.0.name` → `name`). */
export function fieldLabel(path: string): string {
  if (FIELD_LABELS[path]) return FIELD_LABELS[path]!
  const last = path.split('.').pop() ?? path
  return FIELD_LABELS[last] ?? last
}

/**
 * Convierte el error de una llamada a la API en mensajes utilizables.
 *
 * El servidor responde con `data.issues` (ver `server/utils/validation.ts`).
 * ofetch envuelve la respuesta del servidor en `error.data`, así que los
 * detalles llegan en `error.data.data.issues`; se aceptan ambas formas.
 */
export function useFormErrors() {
  const issues = ref<ValidationIssue[]>([])

  /** Extrae los detalles por campo de un error de la API. */
  function readIssues(error: unknown): ValidationIssue[] {
    const body = (error as { data?: unknown })?.data
    const container = (body as { data?: unknown })?.data ?? body
    const list = (container as { issues?: unknown })?.issues
    if (!Array.isArray(list)) return []
    return list
      .filter((issue): issue is ValidationIssue => {
        return Boolean(issue && typeof (issue as ValidationIssue).message === 'string')
      })
      .map((issue) => ({
        path: String(issue.path ?? ''),
        message: String(issue.message),
      }))
  }

  /** Sustituye la lista de errores (validación en cliente o del servidor). */
  function setIssues(next: ValidationIssue[]) {
    issues.value = next
  }

  /**
   * Guarda el error y devuelve el mensaje general para el aviso.
   * Con detalles por campo devuelve "Campo: motivo"; si no, el mensaje del
   * error tal cual (por ejemplo "El usuario ya existe").
   */
  function setError(error: unknown, fallback = 'No se pudo completar la operación'): string {
    const found = readIssues(error)
    if (found.length > 0) {
      issues.value = found
      return summary.value
    }
    issues.value = []
    const body = (error as { data?: { message?: string } })?.data
    return body?.message || (error as { statusMessage?: string })?.statusMessage || fallback
  }

  /** Mensaje asociado a un campo concreto. */
  function errorFor(path: string): string | undefined {
    return issues.value.find((issue) => issue.path === path)?.message
  }

  function clear() {
    issues.value = []
  }

  /** Resumen legible: "Usuario: … · Contraseña: …". */
  const summary = computed(() =>
    issues.value.map((issue) => `${fieldLabel(issue.path)}: ${issue.message}`).join(' · '),
  )

  return {
    issues: computed(() => issues.value),
    summary,
    setIssues,
    setError,
    errorFor,
    clear,
  }
}
