-- Add password_plain column to family_credentials for admin participant creation
-- This allows admins to create participants without re-entering the family password
-- The plaintext password is only accessible by service_role (admin backend)

alter table public.family_credentials
add column if not exists password_plain text;

-- Update existing rows to have empty password_plain (they'll be set on next reset)
update public.family_credentials
set password_plain = ''
where password_plain is null;