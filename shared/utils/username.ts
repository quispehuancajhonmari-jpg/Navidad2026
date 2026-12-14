/**
 * Normalización canónica del nombre de usuario.
 *
 * Vive en `shared/` porque la usan tanto el esquema Zod (cliente y servidor)
 * como los servicios de autenticación: una sola regla evita que "María  Pérez"
 * se guarde distinto de lo que luego se busca al iniciar sesión.
 *
 * - `NFC`: un teclado móvil puede enviar "José" + tilde combinada (U+0301);
 *   sin normalizar, el usuario se vería distinto en la base de datos y el
 *   login no lo encontraría.
 * - `trim` + colapso de espacios: se permiten espacios simples entre palabras,
 *   nunca al inicio, al final ni repetidos.
 * - minúsculas: "Juan Pérez" y "juan pérez" son la misma cuenta.
 */
export function normalizeUsername(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase()
}

/**
 * Versión "flexible" para comparar login: ignora acentos/diacríticos.
 * Permite entrar aunque el usuario se guardó con acento y se escriba sin él
 * (o al revés), siempre que el nombre base coincida.
 */
export function foldUsername(value: string): string {
  return normalizeUsername(value)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}
