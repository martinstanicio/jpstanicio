# jpstanicio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the `jpstanicio` monorepo containing two themed Next.js + Supabase applications (`spracing` mechanic shop with public plate history and staff dashboard, and `elnuevopalacio` auto parts store with landing and contact-info admin) sharing one design system, auth flow, and strict lint/format/test pipeline.

**Architecture:** Turborepo + pnpm monorepo bootstrapped from the shadcn/ui monorepo pattern (`base-vega` / Base UI primitives), with shared workspace packages (`@workspace/ui`, `@workspace/core`, `@workspace/supabase`, `@workspace/auth`, `@workspace/business-info`) consumed by `apps/spracing` and `apps/elnuevopalacio`. Both apps use Next.js App Router RSC + Server Actions talking directly to one Supabase Postgres project enforced by RLS, with a `SECURITY DEFINER` RPC (`get_vehicle_history`) for public plate lookups so `anon` never reads raw vehicle/visit tables.

**Tech Stack:** Node.js 24 LTS, pnpm 10, Turborepo, Next.js (App Router, RSC, Server Actions), React 19, TypeScript `strict` + `noUncheckedIndexedAccess`, Tailwind CSS v4, ReUI (`@reui` registry) + shadcn/ui (`base-vega`) + Watermelon UI (`-base` landing blocks only), Supabase (Postgres, Auth Email OTP, RLS), Google Maps Embed + Places Autocomplete, ESLint flat config + `@shadcn/lint` + Prettier (`prettier-plugin-tailwindcss`), Husky + lint-staged, Vitest, Playwright, GitHub Actions.

**Spec:**
- [TECHNICAL-REQUIREMENTS.md](../../TECHNICAL-REQUIREMENTS.md)
- [APP-FLOW.md](../../APP-FLOW.md)
- Visual references extracted in `/home/martin/.gemini/antigravity/brain/5880d719-6e5c-4b5f-9312-832f2b344a36/scratch/stitch-refs/` (8 Stitch PNGs).

## Global Constraints

- **Locale & copy:** All UI elements in Argentine Spanish (`es-AR`, *voseo*: "Consultá", "Ingresá"), dates `dd/mm/aaaa`, mileage `85.230 km`, time zone `America/Argentina/Buenos_Aires`. All source code, identifiers, SQL, commits, and comments in English.
- **Strict exclusions:** No prices, invoices, quotes, payments, contact forms, booking flows, analytics, rate limiting, PDF export, or vehicle owner personal data anywhere in the system.
- **Component sourcing:** ReUI (`@reui`) first whenever available; shadcn/ui (`base-vega`, Base UI primitives) as fallback; Watermelon UI **blocks only** (`-base` variants) and **only** for landing page sections, with all inner primitives replaced by ReUI/shadcn components. Free ReUI components only.
- **Styling & `@shadcn/lint` discipline:** Every time a component is added to `packages/ui`, add its `shadcn/no-restyle` contract to `@workspace/eslint-config` (modeled on `/home/martin/Downloads/oxlintrc.json`). Use Tailwind classes **only for layout** (`flex`, `grid`, `gap`, `max-w-*`, margins/positioning) — never custom colors, raw hex/palette classes, arbitrary values, inline styles, or typography overrides. All 6 `@shadcn/lint` rules (`no-restyle`, `no-arbitrary-values`, `no-raw-colors`, `no-unknown-classes`, `no-inline-styles`, `require-static-classes`) are `error`; `--max-warnings=0`.
- **Dual theming:** Shared tokens in `packages/ui/src/styles/globals.css`; brand color and display-font overrides only in `themes/spracing.css` (bold red/carbon motorsport, condensed italic display headings) and `themes/elnuevopalacio.css` (deep teal/slate retail). Light + dark mode (`next-themes`, system default) on every screen. WCAG 2.2 AA.
- **NixOS shell note:** On this host, run Node/pnpm via `nix-shell -p nodejs_24 pnpm_10 --run "..."` (or a root `shell.nix` created in Task 1) since `node` is not in the default non-interactive PATH.

## Review Focus

1. **Plate normalization & canonical URL parity:** Inputs like `ab-123-cd`, `  AB 123 cd `, `abc.123`, motorcycles `A123BCD`, or garbage strings must be handled identically by `@workspace/core` and SQL `normalize_plate()`, and `/historial/ab-123-cd` must 308-redirect to `/historial/AB123CD`. (Pinned in Tasks 2, 3, 8.)
2. **Zero public data leakage:** `anon` must be denied `SELECT` on `vehicles` and `visits`; `get_vehicle_history()` must never return `internal_note`, `visit_mechanics`, `vin`, `engine`, or audit columns; soft-deleting a vehicle must immediately make `get_vehicle_history()` return `null`. (Pinned in Task 3 & Task 14.)
3. **AR timezone & split-shift hours:** Overlapping intervals on the same weekday must be rejected; days with no rows render "Cerrado"; "Abierto ahora" and "Vencido" must compute in `America/Argentina/Buenos_Aires` even when server/CI runs in UTC. (Pinned in Tasks 2, 6.)
4. **OTP anti-enumeration & safe `next` redirect:** Requesting an OTP for a non-existent email must return the exact same UI state as a valid email; `/admin/login?next=//evil.com` or `https://evil.com` must sanitize to `/admin`. (Pinned in Task 5 & Task 14.)
5. **Staff workflow integrity guards:** Lower odometer than previous visit warns without blocking; editing a vehicle's plate warns that the public URL changes; archiving a category or make hides it from pickers while preserving past records; `"Otra"` make cannot be renamed or archived. (Pinned in Tasks 11, 12, 13.)

---

## File Structure Overview

```text
jpstanicio/
├── shell.nix                           # NixOS devShell (nodejs_24, pnpm_10, supabase-cli)
├── package.json                        # Root scripts + packageManager pnpm@10
├── pnpm-workspace.yaml
├── turbo.json
├── .husky/pre-commit                   # lint-staged (prettier + eslint)
├── .github/workflows/ci.yml            # format:check, lint, typecheck, test, build, e2e
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   │   ├── 0001_schema_and_functions.sql
│   │   ├── 0002_rls_and_rpcs.sql
│   ├── seed.sql
│   └── templates/magic_link.html       # Spanish 6-digit OTP email template
├── packages/
│   ├── typescript-config/              # base.json, nextjs.json, react-library.json
│   ├── prettier-config/                # index.js (prettier-plugin-tailwindcss)
│   ├── eslint-config/                  # base.js, next.js, react-internal.js, shadcn-contracts.js
│   ├── core/                           # plates, dates/hours (AR), formatters, zod schemas
│   ├── supabase/                       # client.ts, server.ts, proxy.ts, database.types.ts
│   ├── ui/                             # globals.css, themes/*.css, components/*, blocks/*
│   ├── auth/                           # actions.ts, login-view.tsx, guard.ts, sanitize-next.ts
│   └── business-info/                  # queries.ts, actions.ts, public sections, json-ld, editor, account
├── apps/
│   ├── spracing/                       # Landing, /historial/[patente], /admin/**
│   └── elnuevopalacio/                 # Landing, /admin/login, /admin/negocio, /admin/cuenta
└── e2e/                                # Playwright specs + Mailpit OTP helper
```

---

### Task 1: Monorepo Bootstrap, Nix DevShell, Agent Skills & Strict Tooling

**Files:**
- Create: `shell.nix`, `package.json`, `pnpm-workspace.yaml`, `turbo.json`, `.gitignore`, `.prettierrc.mjs`, `.husky/pre-commit`, `.github/workflows/ci.yml`
- Create: `packages/typescript-config/{package.json,base.json,nextjs.json,react-library.json}`
- Create: `packages/prettier-config/{package.json,index.js}`
- Create: `packages/eslint-config/{package.json,base.js,next.js,react-internal.js,shadcn-contracts.js}`
- Create: `apps/spracing/{package.json,next.config.ts,tsconfig.json,eslint.config.mjs,components.json,src/app/layout.tsx,src/app/page.tsx}`
- Create: `apps/elnuevopalacio/{package.json,next.config.ts,tsconfig.json,eslint.config.mjs,components.json,src/app/layout.tsx,src/app/page.tsx}`

**Interfaces:**
- Produces: Workspace scripts `pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm format`, `pnpm format:check`; `@workspace/eslint-config/{base,next,react-internal}` exporting flat configs + `shadcnContracts`; `@workspace/typescript-config/{base,nextjs,react-library}.json`; `@workspace/prettier-config`.

- [ ] **Step 1: Initialize git, `shell.nix`, and install agent skills**

Create `shell.nix` providing `nodejs_24` and `pnpm_10`, initialize git (`git init`), and install the requested agent skills via `npx skills`:
```bash
git init
nix-shell --run "npx skills add vercel/next.js --yes"
nix-shell --run "npx skills add shadcn/ui --yes"
nix-shell --run "npx skills add supabase/agent-skills --yes"
nix-shell --run "npx skills find reui"
nix-shell --run "npx skills find watermelon"
```
Install any discovered ReUI / Watermelon skill packages via `npx skills add <repo> --yes`.

- [ ] **Step 2: Create root Turborepo + pnpm workspace manifests and config packages**

Configure `pnpm-workspace.yaml` (`apps/*`, `packages/*`), `turbo.json` (tasks: `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `format:check`), `packages/typescript-config` (`strict: true`, `noUncheckedIndexedAccess: true`), and `packages/prettier-config` (`semi: false`, `singleQuote: false`, `trailingComma: "es5"`, `tabWidth: 2`, `printWidth: 80`, `endOfLine: "lf"`, `prettier-plugin-tailwindcss` with `tailwindFunctions: ["cn", "cva"]`).

- [ ] **Step 3: Create `@workspace/eslint-config` with `@shadcn/lint` flat config**

Configure `packages/eslint-config/shadcn-contracts.js` exporting the `shadcn/no-restyle` contract array (modeled directly on `/home/martin/Downloads/oxlintrc.json`, scoped initially to core components and expanded as components are added in Task 4). In `base.js`, `react-internal.js`, and `next.js`, enable `@eslint/js`, `typescript-eslint`, `eslint-config-next`, `react-hooks`, `jsx-a11y`, `@shadcn/lint` (all 6 rules as `"error"`), `eslint-config-prettier` last, and `files: ["**/packages/ui/src/components/**"]` override disabling only `shadcn/no-arbitrary-values` and `shadcn/no-restyle` on raw primitives (matching `oxlintrc.json`).

- [ ] **Step 4: Scaffold minimal `apps/spracing` and `apps/elnuevopalacio` with `components.json`**

Each app's `components.json` uses `"style": "base-vega"`, `"rsc": true`, `"tsx": true`, `"registries": { "@reui": "https://reui.io/r/{style}/{name}.json" }`, and aliases pointing to `@workspace/ui`. Wire Husky + `lint-staged` and `.github/workflows/ci.yml`.

- [ ] **Step 5: Verify workspace install, lint, typecheck, format, and build**

Run: `nix-shell --run "pnpm install && pnpm format:check && pnpm lint && pnpm typecheck && pnpm build"`
Expected: Exit code 0, zero warnings.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "chore: bootstrap monorepo, skills, eslint/shadcn-lint, prettier, and CI"
```

---

### Task 2: Shared Core Package (`@workspace/core`)

**Files:**
- Create: `packages/core/package.json`, `packages/core/tsconfig.json`, `packages/core/vitest.config.ts`
- Create: `packages/core/src/{plates.ts,dates.ts,hours.ts,schemas.ts,env.ts,index.ts}`
- Test: `packages/core/src/__tests__/{plates.test.ts,hours.test.ts,schemas.test.ts}`

**Interfaces:**
- Produces:
  - `normalizePlate(raw: string): string`
  - `isValidPlate(normalized: string): boolean`
  - `getPlateFormat(normalized: string): "mercosur" | "old" | null`
  - `formatPlateDisplay(normalized: string): string` (`"AB 123 CD"` | `"ABC 123"`)
  - `AR_TIMEZONE = "America/Argentina/Buenos_Aires"`
  - `getTodayAR(now?: Date): string` (`YYYY-MM-DD`)
  - `formatDateAR(isoDate: string): string` (`dd/mm/aaaa`)
  - `formatKmAR(km: number): string` (`85.230 km`)
  - `isServiceOverdue(nextServiceDate: string | null, now?: Date): boolean`
  - `getOpenStatusAR(hours: BusinessHourRange[], now?: Date): { isOpen: boolean; label: string }`
  - `validateHoursNoOverlap(hours: BusinessHourRange[]): string | null`
  - `buildWhatsAppUrl(number: string, message?: string | null): string`
  - Zod schemas: `plateSchema`, `vehicleFormSchema`, `visitFormSchema`, `businessInfoFormSchema`, `catalogItemSchema`, `publicEnvSchema`

- [ ] **Step 1: Write failing unit tests for plates, AR dates/hours, and schemas**

In `plates.test.ts`: test `normalizePlate` (`"ab-123-cd"` → `"AB123CD"`, `"  abc.123 "` → `"ABC123"`), `isValidPlate` (accepts `AB123CD` and `ABC123`; rejects motorcycles `A123BCD`, `123ABC`, short/long/empty/SQL strings), `formatPlateDisplay` (`"AB 123 CD"`, `"ABC 123"`).
In `hours.test.ts`: test `getOpenStatusAR` across split shifts (`08:00–12:00`, `14:00–18:00`) using UTC timestamps that cross midnight vs `America/Argentina/Buenos_Aires` (Review Focus #3), closed days returning next opening day/time, `isServiceOverdue` at AR midnight boundary, and `validateHoursNoOverlap` rejecting `08:00–13:00` + `12:00–18:00` or `closes <= opens`.
In `schemas.test.ts`: test `visitFormSchema` (rejects future date, 0 work items, 0 mechanics, `nextServiceKm <= odometerKm`, `nextServiceDate <= visitDate`) and `vehicleFormSchema` (requires `makeOther` when make is `"Otra"`).

- [ ] **Step 2: Run tests to verify they fail**

Run: `nix-shell --run "pnpm --filter @workspace/core test"`
Expected: FAIL (modules not found).

- [ ] **Step 3: Implement `plates.ts`, `dates.ts`, `hours.ts`, `schemas.ts`, `env.ts`, and `index.ts`**

Use `Intl.DateTimeFormat("en-CA", { timeZone: AR_TIMEZONE })` for reliable timezone-independent AR date/time extraction without extra date libraries. Export shared test fixture list `PLATE_TEST_FIXTURES` so Task 3 tests SQL `normalize_plate()` against the exact same cases.

- [ ] **Step 4: Run tests, lint, and typecheck**

Run: `nix-shell --run "pnpm --filter @workspace/core test && pnpm --filter @workspace/core lint && pnpm --filter @workspace/core typecheck"`
Expected: All tests PASS, zero lint/type errors.

- [ ] **Step 5: Commit**

```bash
git add packages/core && git commit -m "feat(core): add AR plate engine, timezone/hours helpers, and zod schemas"
```

---

### Task 3: Supabase Schema, RLS, RPCs & `@workspace/supabase` Package

**Files:**
- Create: `supabase/config.toml`, `supabase/migrations/0001_schema_and_functions.sql`, `supabase/migrations/0002_rls_and_rpcs.sql`, `supabase/seed.sql`, `supabase/templates/magic_link.html`
- Create: `packages/supabase/{package.json,tsconfig.json,src/client.ts,src/server.ts,src/proxy.ts,src/database.types.ts,src/index.ts}`
- Test: `packages/supabase/src/__tests__/rls-and-rpc.test.ts`

**Interfaces:**
- Consumes: `@workspace/core` (`PLATE_TEST_FIXTURES`, `publicEnvSchema`)
- Produces:
  - SQL tables: `profiles`, `businesses`, `business_hours`, `vehicle_makes`, `vehicles`, `work_categories`, `visits`, `visit_items`, `visit_mechanics`
  - SQL functions/RPCs: `normalize_plate(text)`, `get_vehicle_history(p_plate text)`, `get_dashboard_stats(p_period text, p_series_mode text)`
  - `@workspace/supabase`: `createBrowserClient()`, `createServerClient()`, `updateSession(request)`, `Database` generated types, `PublicVehicleHistory`, `DashboardStats`

- [ ] **Step 1: Create `supabase/config.toml` and Spanish OTP email template**

Configure `enable_signup = false` (or `shouldCreateUser: false`), `otp_length = 6`, Mailpit local port, and point `auth.email.template.magic_link` to `supabase/templates/magic_link.html` displaying `{{ .Token }}` in Spanish (`Tu código de acceso`).

- [ ] **Step 2: Write SQL migrations `0001_schema_and_functions.sql` and `0002_rls_and_rpcs.sql`**

- `0001`: All 9 tables per `TECHNICAL-REQUIREMENTS.md §5.1` (including `archived_at` + `is_locked` on `vehicle_makes` for `"Otra"`), audit triggers (`set_audit_fields`, `handle_new_user`), `normalize_plate(text)` matching TS regex (`^[A-Z]{3}[0-9]{3}$|^[A-Z]{2}[0-9]{3}[A-Z]{2}$`), partial unique index on `vehicles(plate) WHERE deleted_at IS NULL`, non-overlapping constraint trigger on `business_hours`.
- `0002`: Enable RLS on all tables, apply exact policies from `TECHNICAL-REQUIREMENTS.md §5.2` (both `vehicle_makes` and `work_categories` allow `SELECT, INSERT, UPDATE` for `authenticated`; `anon` only `SELECT` on `businesses`/`business_hours`), `get_vehicle_history(p_plate text)` `SECURITY DEFINER STABLE` returning whitelisted JSONB only, and `get_dashboard_stats(p_period text, p_series_mode text)` (`SECURITY INVOKER`) returning KPIs, visits series, top categories, top makes/models, upcoming services (≤ 30 days or overdue, ordered overdue-first), and last 10 visits.

- [ ] **Step 3: Write `supabase/seed.sql`**

Seed `businesses` (`spracing`, `elnuevopalacio` with realistic placeholder Villa Crespo contact info + split-shift hours), `vehicle_makes` (common AR brands + `"Otra"` with `is_locked = true`), `work_categories` (all 13 spec categories), and dev test users + sample vehicles/visits for local development.

- [ ] **Step 4: Create `@workspace/supabase` clients and generate `database.types.ts`**

Implement `createBrowserClient`, `createServerClient` (`@supabase/ssr`), and `updateSession` for Next.js middleware/proxy. Start local Supabase (`npx supabase start`), apply migrations + seed, and generate `database.types.ts` via `npx supabase gen types typescript --local`.

- [ ] **Step 5: Write and run RLS + RPC integration tests (pins Review Focus #1 & #2)**

In `rls-and-rpc.test.ts` (Vitest against local Supabase):
- Verify `anon` receives empty/error on direct `SELECT` from `vehicles`, `visits`, `visit_items`, `visit_mechanics`.
- Verify `get_vehicle_history()` normalizes every fixture in `PLATE_TEST_FIXTURES` identically to TS, returns public fields only (asserts `internal_note`, `mechanics`, `vin`, `engine`, `created_by` are `undefined`), and returns `null` after soft-deleting a vehicle.

Run: `nix-shell --run "pnpm --filter @workspace/supabase test"`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add supabase packages/supabase && git commit -m "feat(supabase): add schema, RLS policies, RPCs, seed, and typed clients"
```

---

### Task 4: Design System, Dual Brand Themes & ReUI/shadcn Components (`@workspace/ui`)

**Files:**
- Create: `packages/ui/{package.json,tsconfig.json,eslint.config.mjs}`
- Create: `packages/ui/src/lib/utils.ts`
- Create: `packages/ui/src/styles/{globals.css,themes/spracing.css,themes/elnuevopalacio.css}`
- Create: `packages/ui/src/components/*` (installed via shadcn CLI from `@reui` first, shadcn `base-vega` fallback)
- Create: `packages/ui/src/components/{license-plate-badge.tsx,theme-provider.tsx,theme-toggle.tsx}`
- Modify: `packages/eslint-config/shadcn-contracts.js`
- Test: `packages/ui/src/__tests__/license-plate-badge.test.tsx`

**Interfaces:**
- Consumes: `@workspace/core` (`formatPlateDisplay`, `getPlateFormat`)
- Produces: `@workspace/ui/globals.css`, `@workspace/ui/themes/spracing.css`, `@workspace/ui/themes/elnuevopalacio.css`, `@workspace/ui/lib/utils` (`cn`), `@workspace/ui/components/*` (all ReUI/shadcn primitives + `LicensePlateBadge`, `ThemeProvider`, `ThemeToggle`).

- [ ] **Step 1: Author `globals.css` and both brand theme stylesheets**

- `globals.css`: Tailwind v4 `@import "tailwindcss"`, `base-vega` semantic tokens (`--background`, `--foreground`, `--card`, `--muted`, `--border`, `--destructive`, `--radius`, `--chart-1..5`, etc.) for `:root` and `.dark`.
- `themes/spracing.css`: Bold motorsport red primary + carbon dark neutrals (matching Stitch `SP Racing` light/dark screenshots) + `--font-display` condensed/italic heading variable.
- `themes/elnuevopalacio.css`: Trustworthy deep teal primary + clean slate neutrals (matching Stitch `El Nuevo Palacio` screenshot).

- [ ] **Step 2: Install UI components via shadcn CLI (ReUI first, shadcn `base-vega` fallback)**

From `apps/spracing`, check ReUI catalog (`reui.io/llms.txt`) and install `@reui/*` components first, falling back to stock shadcn `base-vega` when ReUI has no equivalent:
`button`, `card`, `input`, `input-group`, `input-otp`, `badge`, `select`, `textarea`, `switch`, `tabs`, `table`, `dialog`, `alert-dialog`, `sheet`, `sidebar`, `dropdown-menu`, `skeleton`, `sonner`, `field`, `label`, `chart`, `separator`, `tooltip`, `empty`, `popover`, `calendar`.
Verify all installed files land in `packages/ui/src/components/` and refactor any raw colors/lint violations to semantic tokens.

- [ ] **Step 3: Add `@shadcn/lint` contracts for every installed component**

Update `packages/eslint-config/shadcn-contracts.js` with `shadcn/no-restyle` contracts for every component in `packages/ui/src/components/` (following the exact pattern in `/home/martin/Downloads/oxlintrc.json`: allowing `layout` and denying `h`, `min-h`, `max-h`, `size` on controls; denying `font-*` on typography slots).

- [ ] **Step 4: Build `LicensePlateBadge`, `ThemeProvider`, and `ThemeToggle` with unit test**

`LicensePlateBadge({ plate, size })` renders Mercosur (`AB 123 CD` with blue top band) vs classic (`ABC 123` high-contrast badge) using semantic tokens, matching the Stitch screenshots. Write a Vitest/RTL test asserting both formats render formatted text and accessible `aria-label`.

- [ ] **Step 5: Verify lint (`--max-warnings=0`), typecheck, and tests**

Run: `nix-shell --run "pnpm --filter @workspace/ui test && pnpm --filter @workspace/ui lint && pnpm --filter @workspace/ui typecheck"`
Expected: PASS, zero warnings.

- [ ] **Step 6: Commit**

```bash
git add packages/ui packages/eslint-config && git commit -m "feat(ui): add dual brand themes, ReUI/shadcn base-vega components, and lint contracts"
```

---

### Task 5: Shared Auth Package (`@workspace/auth`)

**Files:**
- Create: `packages/auth/{package.json,tsconfig.json,eslint.config.mjs}`
- Create: `packages/auth/src/{sanitize-next.ts,actions.ts,guard.ts,login-view.tsx,index.ts}`
- Test: `packages/auth/src/__tests__/auth.test.ts`

**Interfaces:**
- Consumes: `@workspace/supabase` (`createServerClient`, `updateSession`), `@workspace/ui/components/*` (`Card`, `Input`, `InputOTP`, `Button`, `Field`)
- Produces: `sanitizeNextPath(next: string | null | undefined): string`, `requestOtpAction(email: string)`, `verifyOtpAction(email: string, token: string, next?: string)`, `signOutAction()`, `requireAuth(nextPath?: string): Promise<User>`, `LoginView({ brandName, brandSubtitle, logo, nextPath })`, `createAuthProxy(request)`.

- [ ] **Step 1: Write failing tests for `sanitizeNextPath` and `requestOtpAction` (pins Review Focus #4)**

Assert `sanitizeNextPath` accepts `"/admin/vehiculos"` and `"/admin/visitas/nueva?patente=AB123CD"`, and falls back to `"/admin"` for `"//evil.com"`, `"https://evil.com"`, `"javascript:alert(1)"`, `null`, `""`. Assert `requestOtpAction` calls `signInWithOtp({ email, options: { shouldCreateUser: false } })` and returns `{ ok: true }` even when Supabase returns a user-not-found error (no enumeration).

- [ ] **Step 2: Run tests to verify they fail**

Run: `nix-shell --run "pnpm --filter @workspace/auth test"`
Expected: FAIL.

- [ ] **Step 3: Implement `sanitize-next.ts`, `actions.ts`, `guard.ts`, and `login-view.tsx`**

Match `Acceso Personal — Login (/admin/login).png`: centered Card, brand header, Step 1 (email + `Enviar código`), Step 2 (`Revisá tu email`, `Cambiar email`, 6-digit `InputOTP` with auto-submit, `Ingresar`, 60s resend countdown, inline error `"Código incorrecto o vencido"`), bottom `Volver al sitio público` link, layout-only Tailwind classes.

- [ ] **Step 4: Verify tests, lint, and typecheck**

Run: `nix-shell --run "pnpm --filter @workspace/auth test && pnpm --filter @workspace/auth lint && pnpm --filter @workspace/auth typecheck"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/auth && git commit -m "feat(auth): add shared passwordless email OTP login and session guards"
```

---

### Task 6: Shared Business Info Package (`@workspace/business-info`)

**Files:**
- Create: `packages/business-info/{package.json,tsconfig.json,eslint.config.mjs}`
- Create: `packages/business-info/src/{queries.ts,actions.ts,json-ld.tsx,location-section.tsx,contact-hours-section.tsx,related-business-section.tsx,business-info-editor.tsx,account-settings-form.tsx,index.ts}`
- Test: `packages/business-info/src/__tests__/business-info.test.ts`

**Interfaces:**
- Consumes: `@workspace/core` (`getOpenStatusAR`, `validateHoursNoOverlap`, `buildWhatsAppUrl`, `businessInfoFormSchema`), `@workspace/supabase`, `@workspace/ui/components/*`
- Produces: `getBusinessInfo(slug: "spracing" | "elnuevopalacio")` (tagged `business-info-${slug}`), `saveBusinessInfoAction(slug, input)` (calls `revalidateTag`), `updateDisplayNameAction(displayName)`, `BusinessJsonLd`, `LocationSection`, `ContactHoursSection`, `RelatedBusinessSection`, `BusinessInfoEditor`, `AccountSettingsForm`.

- [ ] **Step 1: Write failing unit tests for `BusinessJsonLd` and `saveBusinessInfoAction` validation**

Verify `AutoRepair` schema for `spracing` and `AutoPartsStore` schema for `elnuevopalacio` include address, geo, telephone, and `openingHoursSpecification` (with split shifts mapped to separate entries, closed days omitted). Verify overlapping hours are rejected before DB write (Review Focus #3).

- [ ] **Step 2: Run tests to verify they fail**

Run: `nix-shell --run "pnpm --filter @workspace/business-info test"`
Expected: FAIL.

- [ ] **Step 3: Implement queries, Server Actions, public sections, and admin editors**

- `LocationSection`: lazy-loaded Google Maps Embed API iframe (`q=place_id:...`), formatted address, `Cómo llegar` link.
- `ContactHoursSection`: `tel:` link, WhatsApp button (`buildWhatsAppUrl`), weekly hours table highlighting today in AR time, client-side `Abierto ahora / Cerrado` badge. Hides empty fields gracefully.
- `BusinessInfoEditor`: Google Places Autocomplete (restricted to `ar`, session tokens) + live embed preview, phone, WhatsApp + prefilled message, 7-day split-shift hours editor + `Copiar lunes a todos los días hábiles`, toast on save.
- `AccountSettingsForm`: editable `Nombre para mostrar`, read-only `Email`, `Guardar`, `Cerrar sesión`.

- [ ] **Step 4: Verify tests, lint, and typecheck**

Run: `nix-shell --run "pnpm --filter @workspace/business-info test && pnpm --filter @workspace/business-info lint && pnpm --filter @workspace/business-info typecheck"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/business-info && git commit -m "feat(business-info): add cached loaders, public sections, JSON-LD, and admin editor"
```

---

### Task 7: Watermelon UI Landing Blocks & Both Public Landing Pages

**Files:**
- Create: `packages/ui/src/blocks/{landing-header.tsx,landing-hero.tsx,services-grid.tsx,landing-footer.tsx,index.ts}`
- Modify: `apps/spracing/src/app/{layout.tsx,page.tsx,not-found.tsx,error.tsx,robots.ts,sitemap.ts}`
- Create: `apps/spracing/src/components/{plate-lookup-form.tsx,brand-logo.tsx}`
- Modify: `apps/elnuevopalacio/src/app/{layout.tsx,page.tsx,not-found.tsx,error.tsx,robots.ts,sitemap.ts}`
- Create: `apps/elnuevopalacio/src/components/brand-logo.tsx`

**Interfaces:**
- Consumes: `@workspace/ui/components/*`, `@workspace/business-info`, `@workspace/core` (`normalizePlate`, `isValidPlate`)
- Produces: Shared landing section blocks in `@workspace/ui/blocks` (adapted from Watermelon UI `-base` blocks using ReUI/shadcn components only); full static landings for `spracing` and `elnuevopalacio` with SEO metadata, `sitemap.xml`, `robots.txt`, and branded 404/error pages.

- [ ] **Step 1: Adapt Watermelon UI `-base` blocks into `packages/ui/src/blocks/`**

Fetch/adapt Watermelon UI `-base` landing section blocks (header, split hero, services feature grid, footer) into `packages/ui/src/blocks/`. Replace every inner primitive with ReUI/shadcn components from `@workspace/ui/components/*`, ensure `prefers-reduced-motion` is respected, and verify zero raw colors or custom typography classes.

- [ ] **Step 2: Build `apps/spracing` landing page matching Stitch desktop & mobile refs**

Wire `layout.tsx` (`lang="es-AR"`, self-hosted `next/font` display + sans + mono, `spracing.css`, `ThemeProvider`, `Toaster`). Build `PlateLookupForm` (validates via `normalizePlate`/`isValidPlate`, shows inline error `"Ingresá una patente válida, p. ej. AB123CD o ABC123"`, navigates to `/historial/<NORMALIZED>`). Assemble hero + 8 placeholder services + `LocationSection` + `ContactHoursSection` + `RelatedBusinessSection` (→ `elnuevopalacio`) + footer (`Acceso personal` → `/admin/login`) + `BusinessJsonLd`.

- [ ] **Step 3: Build `apps/elnuevopalacio` landing page matching Stitch desktop ref**

Wire `layout.tsx` (`elnuevopalacio.css`, `ThemeProvider`, `Toaster`), hero with `Consultá por repuestos` WhatsApp CTA, 6 placeholder parts categories ("Todas las marcas" badge), `LocationSection`, `ContactHoursSection`, `RelatedBusinessSection` (→ `spracing`), footer (`Acceso personal` → `/admin/login`), `BusinessJsonLd`, `robots.ts`, `sitemap.ts`, `not-found.tsx`, `error.tsx`.

- [ ] **Step 4: Verify lint, typecheck, and production build for both apps**

Run: `nix-shell --run "pnpm lint && pnpm typecheck && pnpm build"`
Expected: Both apps build cleanly with zero lint warnings.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/src/blocks apps/spracing apps/elnuevopalacio && git commit -m "feat(landings): add Watermelon landing blocks and both public landing pages"
```

---

### Task 8: SP Racing Public Vehicle History (`/historial/[patente]`)

**Files:**
- Create: `apps/spracing/src/app/historial/[patente]/page.tsx`
- Create: `apps/spracing/src/components/{history-share-button.tsx,public-history-view.tsx}`
- Test: `apps/spracing/src/__tests__/historial-routing.test.ts`

**Interfaces:**
- Consumes: `@workspace/core` (`normalizePlate`, `isValidPlate`, `formatDateAR`, `formatKmAR`, `isServiceOverdue`), `@workspace/supabase` (`get_vehicle_history`), `@workspace/business-info` (`getBusinessInfo`), `@workspace/ui/components/*` (`LicensePlateBadge`, `Card`, `Badge`, `Button`, `Empty`)
- Produces: Dynamic route `/historial/[patente]` (`robots: { index: false, follow: false }`), canonical 308 redirect, found/not-found/invalid states, print-friendly layout.

- [ ] **Step 1: Write failing test for plate route resolution (pins Review Focus #1)**

Test helper `resolvePlateRoute(rawParam)`:
- `"ab-123-cd"` → `{ kind: "redirect", canonical: "AB123CD" }`
- `"AB123CD"` → `{ kind: "valid", canonical: "AB123CD" }`
- `"A123BCD"` / `"invalid!"` → `{ kind: "invalid" }`

- [ ] **Step 2: Run test to verify it fails**

Run: `nix-shell --run "pnpm --filter spracing test"`
Expected: FAIL.

- [ ] **Step 3: Implement `/historial/[patente]/page.tsx`, `PublicHistoryView`, and `HistoryShareButton`**

Match `SP Racing — Historial de Vehículo.png`:
- `export const dynamic = "force-dynamic"` and `metadata.robots = { index: false, follow: false }`.
- Non-canonical valid plate → `permanentRedirect("/historial/" + canonical)`.
- Found state: Vehicle identity Card (`LicensePlateBadge`, make/model/version/year, `Compartir` using `navigator.share` with clipboard fallback + `"Link copiado"` toast, compact "Consultar otra patente" bar), `Próximo service` card (with `Vencido` destructive badge if `isServiceOverdue`), newest-first visit cards (date, km, category chips, descriptions, `Repuestos`), bottom WhatsApp CTA, print-friendly `print:hidden` on chrome.
- Not-found state (`Empty` component + `"No encontramos registros para ... en SP Racing."` + WhatsApp CTA + search bar) and invalid plate state.

- [ ] **Step 4: Verify tests, lint, typecheck, and build**

Run: `nix-shell --run "pnpm --filter spracing test && pnpm lint && pnpm typecheck && pnpm --filter spracing build"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/spracing && git commit -m "feat(spracing): add public vehicle service history lookup at /historial/[patente]"
```

---

### Task 9: Staff Admin Shell & El Nuevo Palacio Admin

**Files:**
- Create: `packages/ui/src/blocks/admin-shell.tsx`
- Create: `apps/elnuevopalacio/src/proxy.ts` (or `middleware.ts` per installed Next.js version)
- Create: `apps/elnuevopalacio/src/app/admin/{login/page.tsx,layout.tsx,page.tsx,negocio/page.tsx,cuenta/page.tsx}`
- Create: `apps/spracing/src/proxy.ts`
- Create: `apps/spracing/src/app/admin/{login/page.tsx,layout.tsx,negocio/page.tsx,cuenta/page.tsx}`

**Interfaces:**
- Consumes: `@workspace/auth` (`LoginView`, `requireAuth`, `signOutAction`, `createAuthProxy`), `@workspace/business-info` (`BusinessInfoEditor`, `AccountSettingsForm`), `@workspace/ui/components/sidebar`
- Produces: Reusable `AdminShell` (desktop left sidebar + bottom user menu with display name, `Mi cuenta`, `ThemeToggle`, `Ver sitio`, `Cerrar sesión`; mobile top bar + drawer) and working `/admin/login`, `/admin/negocio`, `/admin/cuenta` in both apps.

- [ ] **Step 1: Build `AdminShell` in `packages/ui/src/blocks/admin-shell.tsx`**

Use ReUI/shadcn `Sidebar` + `Sheet` + `DropdownMenu` matching `SP Racing — Panel Admin (/admin).png`. Props: `brand`, `navItems`, `userDisplayName`, `siteHref`, `onSignOut`, `children`.

- [ ] **Step 2: Wire auth middleware/proxy and admin routes for `elnuevopalacio`**

Protect `/admin/**` (except `/admin/login`); `/admin` redirects to `/admin/negocio`. Sidebar has `Negocio` only.

- [ ] **Step 3: Wire auth middleware/proxy and shared admin routes (`login`, `layout`, `negocio`, `cuenta`) for `spracing`**

Sidebar has `Inicio`, `Vehículos`, `Categorías`, `Marcas`, `Negocio`.

- [ ] **Step 4: Verify lint, typecheck, and build for both apps**

Run: `nix-shell --run "pnpm lint && pnpm typecheck && pnpm build"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add packages/ui/src/blocks/admin-shell.tsx apps/elnuevopalacio apps/spracing && git commit -m "feat(admin): add shared admin shell, auth proxy, and business/account admin pages"
```

---

### Task 10: SP Racing Staff Dashboard Home (`/admin`)

**Files:**
- Create: `apps/spracing/src/app/admin/page.tsx`
- Create: `apps/spracing/src/app/admin/loading.tsx`
- Create: `apps/spracing/src/app/admin/actions.ts` (`resolvePlateAction`)
- Create: `apps/spracing/src/components/admin/{quick-plate-action.tsx,dashboard-kpis.tsx,visits-chart.tsx,top-categories-chart.tsx,top-models-chart.tsx,upcoming-services-card.tsx,recent-visits-table.tsx}`

**Interfaces:**
- Consumes: `@workspace/supabase` (`get_dashboard_stats`), `@workspace/core` (`normalizePlate`, `isValidPlate`, `formatDateAR`, `isServiceOverdue`), `@workspace/ui/components/*` (`InputGroup`, `Card`, `ChartContainer`, `Table`, `Tabs`, `Select`, `LicensePlateBadge`, `Skeleton`, `Empty`)
- Produces: `/admin` dashboard home matching `SP Racing — Panel Admin (/admin).png` + `resolvePlateAction(rawPlate)` routing to `/admin/visitas/nueva?patente=X` (known) or `/admin/vehiculos/nuevo?patente=X` (new).

- [ ] **Step 1: Implement `resolvePlateAction` and `QuickPlateAction`**

Validates plate with `@workspace/core`; checks `vehicles` table for active match; redirects to `/admin/visitas/nueva?patente=<P>` if found or `/admin/vehiculos/nuevo?patente=<P>` if not. Shows inline error on invalid plate.

- [ ] **Step 2: Implement KPI cards, charts (with timeframe/period selectors), upcoming services, and recent visits**

Support URL searchParams (`?series=30d|weeks|months&period=month|3m|year|all`) so server rendering stays clean and shareable. Render `Empty` state (`"Todavía no hay visitas registradas"`) on launch day when counts are zero. Add `loading.tsx` with `Skeleton` cards.

- [ ] **Step 3: Verify lint, typecheck, and build**

Run: `nix-shell --run "pnpm lint && pnpm typecheck && pnpm --filter spracing build"`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add apps/spracing && git commit -m "feat(spracing): add staff dashboard with KPIs, charts, upcoming services, and quick plate entry"
```

---

### Task 11: SP Racing Vehicles CRUD (`/admin/vehiculos/**`)

**Files:**
- Create: `apps/spracing/src/app/admin/vehiculos/{page.tsx,actions.ts,nuevo/page.tsx,[patente]/page.tsx,[patente]/editar/page.tsx}`
- Create: `apps/spracing/src/components/admin/{vehicle-form.tsx,vehicles-table.tsx,delete-vehicle-dialog.tsx}`
- Test: `apps/spracing/src/__tests__/vehicle-actions.test.ts`

**Interfaces:**
- Consumes: `@workspace/core` (`vehicleFormSchema`, `normalizePlate`), `@workspace/supabase`, `@workspace/ui/components/*`
- Produces: `createVehicleAction`, `updateVehicleAction`, `softDeleteVehicleAction`, searchable/sortable paginated `/admin/vehiculos` (matching `SP Racing — Vehículos (/admin/vehiculos).png`), `/admin/vehiculos/nuevo`, `/admin/vehiculos/[patente]`, `/admin/vehiculos/[patente]/editar`.

- [ ] **Step 1: Write failing unit tests for vehicle actions & plate-change detection (pins Review Focus #5)**

Verify duplicate active plate returns a structured conflict error with the existing plate link, soft-delete sets `deleted_at` (never hard-deletes), and editing a vehicle's plate flags `hasPlateChanged` for the UI warning.

- [ ] **Step 2: Run tests to verify they fail**

Run: `nix-shell --run "pnpm --filter spracing test"`
Expected: FAIL.

- [ ] **Step 3: Implement vehicle Server Actions, list table/cards, form, detail page, and delete dialog**

- `/admin/vehiculos`: search by plate/make/model, sort, pagination, desktop Table + mobile cards, `Nuevo vehículo` button.
- `VehicleForm`: preset `vehicle_makes` select (active makes only, plus current make if archived when editing); selecting `"Otra"` reveals `make_other`; on edit, modifying `Patente` displays an amber warning callout that the public link `/historial/<OLD>` will stop working.
- `/admin/vehiculos/[patente]`: header (`LicensePlateBadge`, make/model/version/year, VIN, engine), actions (`Registrar visita`, `Editar vehículo`, `Ver página pública`, `Eliminar` with `AlertDialog`), `Próximo service` card, internal visit timeline (internal note callout, mechanic badges, `"Creado por X · Editado por Y"`), 404 state with `Registrar visita` for that plate.

- [ ] **Step 4: Verify tests, lint, typecheck, and build**

Run: `nix-shell --run "pnpm --filter spracing test && pnpm lint && pnpm typecheck && pnpm --filter spracing build"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/spracing && git commit -m "feat(spracing): add vehicles list, create/edit forms, detail timeline, and soft delete"
```

---

### Task 12: SP Racing Visits CRUD (`/admin/visitas/**`)

**Files:**
- Create: `apps/spracing/src/app/admin/visitas/{actions.ts,nueva/page.tsx,[id]/page.tsx,[id]/editar/page.tsx}`
- Create: `apps/spracing/src/components/admin/{visit-form.tsx,delete-visit-dialog.tsx}`
- Test: `apps/spracing/src/__tests__/visit-actions.test.ts`

**Interfaces:**
- Consumes: `@workspace/core` (`visitFormSchema`, `getTodayAR`), `@workspace/supabase`, `@workspace/ui/components/*`
- Produces: `createVisitAction`, `updateVisitAction`, `softDeleteVisitAction`, `/admin/visitas/nueva?patente=X` (matching `SP Racing — Nueva Visita (/admin/visitas/nueva).png`), `/admin/visitas/[id]`, `/admin/visitas/[id]/editar`.

- [ ] **Step 1: Write failing unit tests for visit validation & lower-odometer warning (pins Review Focus #5)**

Assert `shouldWarnLowerOdometer(enteredKm, lastRecordedKm)` returns `true` when `enteredKm < lastRecordedKm` while `visitFormSchema` still validates it as valid (non-blocking warning). Assert `visitFormSchema` rejects empty `items` or empty `mechanicIds`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `nix-shell --run "pnpm --filter spracing test"`
Expected: FAIL.

- [ ] **Step 3: Implement visit Server Actions, `VisitForm`, detail page, and soft-delete dialog**

Match `SP Racing — Nueva Visita (/admin/visitas/nueva).png`:
- Vehicle context banner (`LicensePlateBadge`, make/model/year, `Último km`).
- `Fecha` (default today AR, back-dating allowed, future rejected) + `Kilometraje` (non-blocking warning when `< lastKm`).
- Repeatable `Trabajos realizados` cards (`Categoría` from active `work_categories`, `Descripción`, `Repuestos`, remove button, `+ Agregar trabajo`).
- `Mecánicos` multi-select chip picker defaulting to current logged-in user.
- `Próximo service (opcional)` (`Kilometraje`, `Fecha`) + `Nota interna` labeled `"Solo visible para el personal · No se muestra al público"`.
- Unsaved-changes browser confirmation guard; on save → redirect to `/admin/vehiculos/[patente]` with toast `"Visita registrada"` and `"Ver página pública"` action.

- [ ] **Step 4: Verify tests, lint, typecheck, and build**

Run: `nix-shell --run "pnpm --filter spracing test && pnpm lint && pnpm typecheck && pnpm --filter spracing build"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/spracing && git commit -m "feat(spracing): add visit create/edit forms, detail view, and soft delete"
```

---

### Task 13: SP Racing Catalog Management (`/admin/categorias` & `/admin/marcas`)

**Files:**
- Create: `apps/spracing/src/app/admin/categorias/{page.tsx,actions.ts}`
- Create: `apps/spracing/src/app/admin/marcas/{page.tsx,actions.ts}`
- Create: `apps/spracing/src/components/admin/catalog-manager.tsx`
- Test: `apps/spracing/src/__tests__/catalog-actions.test.ts`

**Interfaces:**
- Consumes: `@workspace/core` (`catalogItemSchema`), `@workspace/supabase`, `@workspace/ui/components/*`
- Produces: Reusable `CatalogManager` component + Server Actions for `work_categories` and `vehicle_makes` (create, rename, reorder, archive/restore).

- [ ] **Step 1: Write failing tests for catalog rules (pins Review Focus #5)**

Assert attempting to rename or archive a locked make (`"Otra"`, `is_locked = true`) returns an error and does not mutate the row; duplicate name returns a friendly Spanish validation error; archiving sets `archived_at` without deleting.

- [ ] **Step 2: Run tests to verify they fail**

Run: `nix-shell --run "pnpm --filter spracing test"`
Expected: FAIL.

- [ ] **Step 3: Implement `CatalogManager` and both pages**

Shared list with `Nueva categoría` / `Nueva marca`, up/down or drag reorder, inline rename, `Archivar` / `Restaurar` toggle (with Active / Archivados filter), and locked indicator on `"Otra"` in `/admin/marcas`.

- [ ] **Step 4: Verify tests, lint, typecheck, and build**

Run: `nix-shell --run "pnpm --filter spracing test && pnpm lint && pnpm typecheck && pnpm --filter spracing build"`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/spracing && git commit -m "feat(spracing): add work categories and vehicle makes admin CRUD"
```

---

### Task 14: Playwright E2E Suite & Final Verification

**Files:**
- Create: `playwright.config.ts`, `e2e/helpers/mailpit.ts`, `e2e/spracing-public.spec.ts`, `e2e/auth-otp.spec.ts`, `e2e/spracing-staff-flow.spec.ts`, `e2e/business-info.spec.ts`
- Modify: `.github/workflows/ci.yml` (wire local Supabase + Playwright E2E job)

**Interfaces:**
- Consumes: Running `apps/spracing` (port 3000), `apps/elnuevopalacio` (port 3001), local Supabase (`supabase start`) + Mailpit HTTP API (`http://127.0.0.1:54324/api/v1/messages`).
- Produces: Automated E2E verification of all 4 critical user journeys from `TECHNICAL-REQUIREMENTS.md §11`.

- [ ] **Step 1: Create Playwright config and Mailpit OTP reader helper**

`getLatestOtpForEmail(email)` polls Mailpit API and extracts the 6-digit token from the Spanish OTP email.

- [ ] **Step 2: Write the 4 E2E test suites**

1. `spracing-public.spec.ts`: Plate search from landing hero → `/historial/AB123CD` (found, no internal note/mechanic names in DOM, `noindex` meta tag), `/historial/ab-123-cd` redirects to `/historial/AB123CD`, unknown plate shows `"No encontramos registros"`, invalid plate shows inline error.
2. `auth-otp.spec.ts`: Unknown email shows identical Step 2 screen (no enumeration); seeded staff user logs in with 6-digit Mailpit OTP on both `spracing` and `elnuevopalacio`; `?next=//evil.com` lands on `/admin`.
3. `spracing-staff-flow.spec.ts`: Login → enter new plate on dashboard → create vehicle → create visit with internal note → verify public `/historial/<PLATE>` shows the visit without internal note/mechanic names → soft-delete visit → verify public page updates.
4. `business-info.spec.ts`: Login on `elnuevopalacio` → edit phone, WhatsApp, and split-shift hours on `/admin/negocio` → save → visit landing `/` and verify updated contact info is rendered.

- [ ] **Step 3: Run full verification suite**

Run:
```bash
nix-shell --run "pnpm format:check && pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm test:e2e"
```
Expected: All checks and E2E specs PASS with zero warnings.

- [ ] **Step 4: Commit**

```bash
git add playwright.config.ts e2e .github/workflows/ci.yml && git commit -m "test(e2e): add Playwright suite covering public lookup, OTP auth, visits, and business info"
```
