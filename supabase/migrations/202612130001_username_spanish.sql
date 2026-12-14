-- Nombre de usuario con caracteres del español (tildes, ñ, diéresis) y espacios.
--
-- Reglas (en sincronía con `shared/schemas/auth.ts`):
--   * minúsculas: la app normaliza con `normalizeUsername` antes de insertar.
--   * letras a-z + á é í ó ú ü ñ, números, punto, guion y guion bajo.
--   * espacios simples solo entre palabras (sin espacios al inicio/fin ni dobles).
--   * entre 3 y 30 caracteres.
--
-- La clase se escribe en minúsculas a propósito: así el check no depende del
-- locale de Postgres (`~*` no pliega "Á" a "á" en el locale C).

alter table public.profiles
  drop constraint if exists profiles_username_format;

alter table public.profiles
  add constraint profiles_username_format
  check (
    username ~ '^[a-z0-9._\-áéíóúüñ]+( [a-z0-9._\-áéíóúüñ]+)*$'
    and char_length(username) between 3 and 30
  );
