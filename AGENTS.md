# AGENTS.md

## Project snapshot
- Nuxt 4 app (`nuxt@^4.7.1`, Vue 3, TypeScript) with the Phase 0 foundation applied: Tailwind CSS 4, PWA module (disabled in dev), Vitest, Playwright and a shared UI shell.
- Implemented surface today: authentication prototype (server-side login/logout/me, admin family/user provisioning, family password reset, RLS base migration), the Phase 2 domain schema (`events`, `event_members`, `draw_executions`, `assignments`, `draw_presentations`, enums, integrity triggers and RLS) and the Phase 3 administrative modules (families/participants/events CRUD, enrollments, family password reset, history, audit trail and the `/admin` UI). The draw engine and presentation UI are not implemented yet.
- Product/architecture intent is documented (Spanish) in `README.md` and `docs/` (`srs.md`, `documento-tecnico.md`, `modelo-de-datos.md`, `reglas-de-negocio.md`, `casos-de-uso.md`, `test.md`, `ADR/general.md`, `auth-prototype-step1.md`, `domain-schema.md`, `admin-modules.md`). Treat these as planning specs; verify against code/config before assuming a feature exists.

## Commands (pnpm)
- Package manager: `pnpm` (use this; `pnpm-lock.yaml` present). `pnpm-workspace.yaml` only sets `allowBuilds` for `esbuild` (not a multi-package workspace).
- Install: `pnpm install` (runs `postinstall` -> `nuxt prepare`, which generates `.nuxt/` tsconfig files referenced by `tsconfig.json`).
- Dev server: `pnpm dev` (`nuxt dev`).
- Build: `pnpm build` (`nuxt build`).
- Static generate: `pnpm generate` (`nuxt generate`).
- Preview production build: `pnpm preview` (`nuxt preview`).
- Typecheck: `pnpm typecheck` (`nuxt typecheck`, requires `vue-tsc` + TypeScript 5.x; TS 7 is not yet supported by vue-tsc).
- Unit tests: `pnpm test` (`vitest run`); watch mode: `pnpm test:watch`.
- E2E tests: `pnpm test:e2e` (`playwright test`). First run needs `pnpm exec playwright install chromium`. Playwright reuses an existing dev server on port 3000; Nuxt 4 refuses to start a second dev server for the same directory, so avoid setting a different `PORT` unless the running server is stopped. `pnpm e2e:cleanup` removes leftovers from interrupted runs.
- Auth gate check: `pnpm auth:gate:check` (read-only Supabase connectivity). Full §8.3 gate: `pnpm auth:gate` (needs `AUTH_GATE_ADMIN_USERNAME`/`AUTH_GATE_ADMIN_PASSWORD`) or `pnpm auth:gate --bootstrap-admin` (temporary admin, auto-deleted). Requires both auth migrations applied and a running dev server.
- Domain schema check: `pnpm db:check` (read-only; verifies Phase 2 tables, columns and RLS helper functions). Requires `202612110003_domain_schema.sql` and `202612110004_audit_log.sql` applied.
- Domain constraints + RLS test: `pnpm db:test` (creates temporary users/data via the service role, signs in as participants and asserts RLS/constraints, then cleans up). Does not need the dev server. Apply `202612110004_audit_log.sql` for the audit-log assertions.
- Development seed: `supabase/seed.sql` (~70 fictional participants, 10 families, one drawn event). Idempotent, development only; run it manually in the Supabase SQL Editor.
- No lint/format scripts or ESLint/Prettier config are defined yet. Do not invent commands; add them to `package.json` if you introduce the tooling.

## Structure / conventions
- Current code lives under `app/` (Nuxt 4 `app/` directory). Entry is `app/app.vue`, which renders `NuxtLayout` + `NuxtPage`.
- UI foundation: `app/layouts/default.vue`, `app/components/` (`AppButton`, `AppField`, `AppAlert`, `AppLogo`, `EmptyState`, `LoadingSpinner`), `app/error.vue`, and Tailwind entry `app/assets/css/main.css`.
- `docs/documento-tecnico.md` proposes the target structure (`app/components|composables|layouts|middleware|pages|types`, `server/api|services|repositories|utils`, `shared/schemas|types|constants`, `supabase/migrations`, `tests/unit|e2e`). `app/`, `server/`, `shared/`, `supabase/` and `tests/` now exist; `shared/constants` and most domain modules are still pending. Keep the documented boundaries (pages thin; server logic in services; no privileged logic in client).
- Domain data layer (Phase 2): `supabase/migrations/202612110003_domain_schema.sql` defines `events`, `event_members`, `draw_executions`, `assignments`, `draw_presentations`, enums, integrity triggers and RLS; `202612110004_audit_log.sql` adds append-only `audit_log`. `shared/types/domain.ts` + `shared/schemas/domain.ts` mirror it. `supabase/seed.sql` loads development data and `scripts/db-test.ts` validates constraints/RLS end-to-end. `docs/domain-schema.md` documents the model.
- Admin modules (Phase 3): `server/repositories/*` (data access), `server/services/admin-*.service.ts` (validation + `requireAdminUser` + audit), thin endpoints in `server/api/admin/**`, contracts in `shared/types/admin.ts` + `shared/schemas/admin.ts`, UI in `app/pages/admin/**` with the typed client `app/composables/useAdmin.ts` and the named guard `app/middleware/admin.ts`. `docs/admin-modules.md` documents endpoints, audit actions and e2e. Draw engine and presentation UI are still pending.
- Installed stack: Tailwind CSS 4 (`@tailwindcss/vite`), `@lucide/vue` icons, Supabase JS/SSR, Zod, PWA via `@vite-pwa/nuxt`, Vitest, Playwright. PWA is intentionally disabled in dev (`pwa.devOptions.enabled = false`) and currently only uses an SVG icon; generated PNG icons and offline handling belong to the PWA phase.
- Auth hardening: `server/utils/session-version.ts` signs an app-level session cookie so a family password reset invalidates existing sessions; it depends on `profiles.sessions_valid_after` (migration `202612110002_auth_session_version.sql`). `scripts/auth-gate.ts` automates the §8.3 checklist against a real Supabase project.

## Environment / safety
- `.env` is gitignored (and a local `.env` may exist with Supabase values). Never commit secrets or paste credential values into code, docs, or messages. If env vars are needed, add/update `.env.example` (allowed by `.gitignore`) with placeholder names only.
- No CI workflows or repo-level agent-rule files (`.cursor/`, `.github/copilot-instructions.md`, `CLAUDE.md`) were found.

## Editing notes
- Existing docs contain some Spanish text with mojibake/encoding artifacts; preserve file encoding and avoid rewriting unrelated text when editing them.
- Keep changes small and consistent with the current Nuxt scaffold unless the task explicitly implements a documented feature.
- Nuxt UI pitfalls learned in Phase 3: `AppButton` disables itself when `loading` is true (use a separate flag for "form open" vs "submitting"); admin pages must use `useRequestFetch()` so SSR forwards the session cookie; `useAsyncData` results must be exposed as `computed` over `.data` so refreshes propagate; inline multi-statement template handlers (`const x = ...` inside `@submit.prevent`) break the Vue template compiler — move them to a method.
