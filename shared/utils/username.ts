/**
 * Normalización canónica del nombre de usuario.
 *
 * Vive en `shared/` porque la usan tanto el esquema Zod (cliente y servidor)
 * como los servicios de autenticación: una sola regla evita que "María  Pérez"
 * se guarde distinto de lo que luego se busca al iniciar sesión.
 *
 * - `NFC`: un teclado móvil puede enviar "Jose" + tilde combinada (U+0301);
 *   sin normalizar, el usuario se vería distinto en la base de datos y el
 *   login no lo encontraría.
 * - `trim` + colapso de espacios: se permiten espacios simples entre palabras,
 *   nunca al inicio, al final ni repetidos.
 * - minúsculas: "Juan Pérez" y "juan pérez" son la misma cuenta.
 */
export function normalizeUsername(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
}
