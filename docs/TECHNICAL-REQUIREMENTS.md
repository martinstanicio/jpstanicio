# jpstanicio — Technical Requirements

> Status: Approved · Last updated: 2026-12-13
> Companion document: [APP-FLOW.md](./APP-FLOW.md)

Items marked **(builder call)** were not explicitly decided by the product owner; they are sensible defaults that may be revisited.

---

## 1. Purpose and scope

`jpstanicio` is a monorepo containing two Next.js applications for two related businesses owned by the same family:

| App | Business | Purpose |
|---|---|---|
| `spracing` | SP Racing — mechanic shop | Landing page + public vehicle service history (lookup by plate) + staff dashboard to register shop visits |
| `elnuevopalacio` | El Nuevo Palacio — auto parts store | Landing page + minimal staff area to edit the business contact info |

Both landings share the same structure (hero, services, location map, contact info, related-services cross-link) and the same design system, with distinct brand themes.

### 1.1 Goals

- Give SP Racing clients a zero-friction way to see their car's full shop history by typing the plate, so they can track maintenance intervals.
- Let prospective third-party buyers see what was done to a vehicle at SP Racing via a shareable link.
- Let staff register their daily work quickly from phone or desktop.
- Let staff keep each business's contact block (address, phone, WhatsApp, hours) up to date without a developer.
- Share one design system, one lint/format policy and one Supabase backend across both apps.

### 1.2 Non-goals (explicitly out of scope)

- Prices, invoices, quotes, payments or any related documentation — **anywhere** in the system.
- Storing any personal data about vehicle owners (names, phones, emails, DNI). Customer accounts or logins.
- Appointments/booking, contact forms, inbound messaging.
- Roles or permissions beyond "authenticated user".
- Product catalog, stock or e-commerce for El Nuevo Palacio.
- Editing hero copy, services lists or images from the UI (they live in code).
- Analytics/tracking, cookie banners.
- Rate limiting of the public lookup.
- PDF export of histories.
- Motorcycles or non-Argentine/legacy plates.
- Importing historical records (the history starts on launch day; an import may be a later task).
- Multi-language UI.

### 1.3 Anti-goals (would be a failure even if it "works")

- Any owner-identifying data, internal note, or mechanic name appearing on a public page.
- History pages being indexed by search engines.
- Design drift: raw colors, arbitrary values or ad-hoc restyling of shared components in app code.
- Two implementations of the same component (e.g. a Watermelon button next to a ReUI button).

---

## 2. Locale and content

- UI language: **Spanish (Argentina, `es-AR`)** only — voseo ("Consultá", "Ingresá").
- Source code, identifiers, commits, comments, DB schema: **English**.
- Time zone: `America/Argentina/Buenos_Aires` for all date logic ("today", "overdue", "open now").
- Formats: dates `dd/mm/aaaa`; km with thousands separator `123.456 km`; phones in E.164 (`+54…`) in storage, displayed in local format.
- Placeholder content (real lists to be supplied before implementation):
  - SP Racing services: Mecánica general, Service general, Frenos, Suspensión, Distribución, Diagnóstico/escáner, Electricidad, Aire acondicionado.
  - El Nuevo Palacio categories: Motor, Frenos, Suspensión, Filtros y lubricantes, Electricidad, Accesorios — "todas las marcas".

---

## 3. Architecture

### 3.1 Chosen approach

**Shared feature packages + Server Components / Server Actions + Supabase RLS + a public `SECURITY DEFINER` lookup function.**

- Both apps are Next.js App Router apps that read data in React Server Components and mutate via Server Actions, talking to Supabase directly with the user's session (RLS enforces access). No separate API layer.
- Features used by both apps (login, business-info editor, contact/map/hours sections) live in shared workspace packages and are imported by each app.
- The public plate lookup is a Postgres function callable by `anon` that takes a plate and returns only whitelisted public fields. Tables themselves are **not** readable by `anon`, so the vehicle list cannot be enumerated or dumped through the public API key.

Alternatives considered: (B) duplicating login/editor in each app and sharing only UI + Supabase client — rejected, duplicates logic; (C) a separate API service — rejected, unnecessary moving part for this size.

### 3.2 Monorepo layout

Bootstrapped with `shadcn init --monorepo` (Turborepo + pnpm), then extended:

```text
jpstanicio/
├── apps/
│   ├── spracing/               # Next.js app (landing, /historial, /admin)
│   │   └── components.json     # points to @workspace/ui
│   └── elnuevopalacio/         # Next.js app (landing, /admin)
│       └── components.json
├── packages/
│   ├── ui/                     # @workspace/ui — ReUI + shadcn/ui components, Watermelon landing blocks, tokens, themes
│   │   └── src/
│   │       ├── components/     # shared components (ReUI first, shadcn/ui fallback)
│   │       ├── blocks/         # landing-section blocks adapted from Watermelon UI (builder may rename)
│   │       ├── lib/utils.ts    # cn()
│   │       └── styles/
│   │           ├── globals.css         # Tailwind v4 entry, shared tokens (spacing, radius, type scale)
│   │           └── themes/
│   │               ├── spracing.css    # brand color tokens (light + dark)
│   │               └── elnuevopalacio.css
│   ├── supabase/               # @workspace/supabase — browser/server/proxy clients, generated DB types
│   ├── auth/                   # @workspace/auth — email-OTP login UI + actions, session guard helpers
│   ├── business-info/          # @workspace/business-info — public contact/map/hours sections, admin editor, loaders, JSON-LD
│   ├── core/                   # @workspace/core — plate normalization/validation, zod schemas, date/format helpers (es-AR)
│   ├── eslint-config/          # @workspace/eslint-config — shared flat configs
│   ├── typescript-config/      # @workspace/typescript-config
│   └── prettier-config/        # @workspace/prettier-config
├── supabase/                   # Supabase CLI project: config.toml, migrations/, seed.sql, templates/ (email)
├── docs/
├── .github/workflows/
├── turbo.json
├── pnpm-workspace.yaml
└── package.json
```

Package boundaries (builder may refine names):
- Apps may import any package; packages never import apps.
- `ui` has no data/Supabase dependencies.
- App-specific compositions (e.g. SP Racing dashboard widgets) stay in the app.

### 3.3 Core stack

| Concern | Choice |
|---|---|
| Runtime | Node.js 24 LTS, pnpm 10 (pinned via `packageManager`) |
| Monorepo | Turborepo |
| Framework | Next.js latest stable (App Router, RSC, Server Actions), React 19, TypeScript `strict` (+ `noUncheckedIndexedAccess`) |
| Styling | Tailwind CSS v4, CSS variables theming |
| Components | ReUI (`@reui` registry) first, shadcn/ui as fallback, Watermelon UI blocks for landing sections only — all installed via the shadcn CLI into `packages/ui` (see §3.4) |
| Primitives / style | **Base UI** primitives, shadcn style **`base-vega`** (clean, neutral, roomier spacing) |
| Forms | react-hook-form + zod, rendered with ReUI form/field components (shadcn Field fallback) |
| Charts | ReUI chart components where available, otherwise shadcn Chart (Recharts) |
| Dark mode | `next-themes` (system default + toggle) |
| Backend | Supabase (Postgres, Auth, RLS), `@supabase/ssr` |
| Maps | Google Maps Platform (Embed API + Places Autocomplete) |
| Email | Resend as custom SMTP for Supabase Auth |
| Hosting | Vercel (two projects), Supabase Cloud (one project shared by both apps) |

### 3.4 Component sourcing policy

All components are owned source code in `packages/ui`, installed with the shadcn CLI run from an app directory. Every `components.json` uses style `base-vega` and declares the registries:

```json
{
  "style": "base-vega",
  "registries": {
    "@reui": "https://reui.io/r/{style}/{name}.json"
  }
}
```

(Watermelon blocks are added by their registry URL, `https://registry.watermelon.sh/r/<name>.json`, or via a `@watermelon` namespace entry — builder's choice.)

Order of preference, for **every** screen (landing, history, auth, admin):

1. **ReUI** (https://reui.io, reference: https://reui.io/llms.txt) — use its component whenever one exists for the need.
2. **shadcn/ui** (`base-vega`) — only when ReUI has no equivalent.
3. **Watermelon UI** — **blocks only, and only for landing page sections** (hero, services, location, contact, related services, footer). Never used in `/historial`, auth or admin screens, and Watermelon *components* are never installed.

Rules for Watermelon blocks:
- Use a block for its layout/composition and motion; replace every component it depends on (buttons, cards, badges, inputs…) with the ReUI equivalent (or shadcn/ui if ReUI lacks it), so all primitives are Base UI and there is one implementation of each component.
- Prefer the `-base` variant of a block (theme tokens instead of hard-coded colors).
- Adapted blocks live in `packages/ui` (e.g. `src/blocks/`) so both landings can reuse them with their brand theme.

General:
- Free ReUI components only; no ReUI Pro license is assumed **(builder call)**.
- Any installed registry code that violates lint rules must be refactored to tokens. `eslint-disable` is allowed only inline with a justification comment; no blanket file/folder ignores.
- Accessibility must hold after adapting blocks (Base UI primitives provide keyboard/ARIA behavior; custom block markup must be checked).

---

## 4. Design system and theming

- One shared token set in `packages/ui/src/styles/globals.css`: type scale, spacing, radius, shadows, motion.
- Each app imports `globals.css` plus its brand theme file, which only overrides **color tokens** (`--primary`, `--accent`, `--chart-*`, etc.) and font-family tokens, for both light and dark.
- Brand direction (exact colors come from the existing logos, to be provided):
  - **SP Racing** — bold, motorsport: strong contrast, condensed/italic display headings.
  - **El Nuevo Palacio** — trustworthy, retail: clean, organized, catalog-like.
- Light + dark mode on landings and dashboards; defaults to system preference; toggle in header (landing) and user menu (admin).
- Base visual style: shadcn `base-vega` (clean, neutral, roomier spacing); brand personality comes from color, typography and the landing blocks, not from per-app component variants.
- Fonts via `next/font`, self-hosted.
- Accessibility target: **WCAG 2.2 AA** (contrast in both themes, focus rings, keyboard navigation, labeled inputs, `prefers-reduced-motion` respected by landing-block animations).

---

## 5. Data model (Supabase Postgres)

All tables live in `public`, have RLS enabled, and are created via SQL migrations in `supabase/migrations`. Generated TypeScript types live in `packages/supabase`.

Common audit columns on operational tables: `created_at`, `created_by` (→ `profiles.id`), `updated_at`, `updated_by`, set by triggers from `auth.uid()`. Soft delete via `deleted_at` (+ `deleted_by`) where noted.

### 5.1 Tables

**`profiles`** — one per auth user (created by trigger on `auth.users` insert)
- `id uuid pk` → `auth.users.id`
- `display_name text not null` (default: local part of email)
- `created_at`, `updated_at`

**`businesses`** — exactly two rows, seeded: `spracing`, `elnuevopalacio`
- `slug text pk` (check in the two values)
- `name text not null`
- `address text` (formatted address from Places)
- `place_id text` (Google Place ID)
- `lat double precision`, `lng double precision`
- `phone text` (E.164)
- `whatsapp_number text` (E.164 digits for `wa.me`)
- `whatsapp_message text` (prefilled message)
- `updated_at`, `updated_by`

**`business_hours`** — opening hours, supports split shifts (common in AR, e.g. 8–12 and 14–18) **(builder call)**
- `id`, `business_slug` → `businesses`, `weekday smallint` (0=domingo … 6=sábado), `opens_at time`, `closes_at time`
- A weekday with no rows = "Cerrado". Ranges on the same day must not overlap.

**`vehicle_makes`** — preset list of brands common in Argentina (seeded, includes "Otra"), editable by users
- `id`, `name text unique not null`, `sort_order int`, `archived_at timestamptz null`
- Users can add, rename and reorder; instead of deleting, a make is archived (hidden from pickers, still shown on existing vehicles) **(builder call)**. "Otra" cannot be archived or renamed.
- audit columns

**`vehicles`** (soft delete)
- `id uuid pk`
- `plate text not null` — normalized (see §7); unique among non-deleted rows (partial unique index)
- `make_id` → `vehicle_makes`, `make_other text` (required when make is "Otra")
- `model text not null`, `version text null`, `year smallint` (1950 … current year + 1)
- `vin text null`, `engine text null`
- audit columns, `deleted_at`, `deleted_by`

**`work_categories`** — preset list, editable by users
- `id`, `name text unique not null`, `sort_order int`, `archived_at timestamptz null`
- Seed: Cambio de aceite y filtros, Frenos, Suspensión, Distribución, Embrague, Motor, Electricidad, Neumáticos/Alineación y balanceo, Refrigeración, Aire acondicionado, Diagnóstico/Escáner, Service general, Otro
- Users can add and rename; instead of deleting, a category is archived (hidden from pickers, still shown on past records) **(builder call)**
- audit columns

**`visits`** — one per shop visit (soft delete)
- `id uuid pk`, `vehicle_id` → `vehicles`
- `visit_date date not null` (default today AR; not in the future; back-dating allowed)
- `odometer_km integer not null` (≥ 0)
- `next_service_km integer null`, `next_service_date date null`
- `internal_note text null` — **never public**
- audit columns, `deleted_at`, `deleted_by`

**`visit_items`** — work done in a visit (≥ 1 per visit)
- `id`, `visit_id` → `visits` (cascade), `position smallint`
- `category_id` → `work_categories` (required)
- `description text null`, `parts text null` (free text)

**`visit_mechanics`** — who did the work (≥ 1 per visit)
- `visit_id` → `visits`, `profile_id` → `profiles`, pk (visit_id, profile_id)

### 5.2 Row Level Security

| Table | `anon` | `authenticated` |
|---|---|---|
| `businesses`, `business_hours` | SELECT | SELECT, UPDATE (hours: INSERT/UPDATE/DELETE) |
| `vehicle_makes`, `work_categories` | — | SELECT, INSERT, UPDATE |
| `vehicles`, `visits` | — | SELECT where `deleted_at is null`; INSERT; UPDATE (soft delete = UPDATE setting `deleted_at`) |
| `visit_items`, `visit_mechanics` | — | full CRUD when parent visit is not deleted |
| `profiles` | — | SELECT all; UPDATE own row |

- No hard DELETE on `vehicles`/`visits` for any client role. Restoring soft-deleted rows is done manually in the Supabase dashboard.
- Soft-deleting a vehicle hides its visits too (public lookup returns "not found").
- Every authenticated user has the same permissions in both apps (single role).

### 5.3 Public lookup function

`public.get_vehicle_history(p_plate text) returns jsonb` — `SECURITY DEFINER`, `STABLE`, `search_path` pinned, `EXECUTE` granted to `anon` and `authenticated`.

- Normalizes `p_plate` the same way as the app; returns `null` if no non-deleted vehicle matches.
- Returns **only**: plate, make (or `make_other`), model, version, year; `next_service` (`km`, `date`) taken from the most recent visit (by `visit_date`, then `created_at`); and visits (newest first) each with `visit_date`, `odometer_km`, items (`category name`, `description`, `parts`).
- Must **never** return: internal notes, mechanic names/ids, audit columns, VIN, engine **(builder call: VIN/engine hidden publicly)**.

### 5.4 Dashboard queries (authenticated)

Implemented as SQL views or RPCs (builder chooses), all excluding soft-deleted rows:
- KPIs: visits today / this week / this month; distinct vehicles serviced (this month and all time).
- Visits over time: daily counts, last 30 days (with week/month toggle).
- Top work categories (count of `visit_items` by category, selectable period).
- Top makes/models serviced.
- Recent visits: last 10.
- Upcoming services: vehicles whose **latest** visit has `next_service_date` ≤ today + 30 days, including overdue; sorted by date. (Km-based due cannot be computed without current km; it is shown only on the vehicle page.)

---

## 6. Authentication

- Supabase Auth **email one-time code** (no passwords, no magic links, no OAuth).
- `signInWithOtp({ email, options: { shouldCreateUser: false } })` → `verifyOtp({ email, token, type: 'email' })`. 6-digit code.
- Users are created manually in the Supabase dashboard. No self sign-up (disabled in project settings).
- The email template is customized (Spanish) to show `{{ .Token }}` as a code rather than a link; stored in `supabase/templates/` and applied to the cloud project.
- To avoid account enumeration, the login screen shows the same message whether or not the email exists.
- Sessions use `@supabase/ssr` cookies. Each app's Next.js proxy/middleware refreshes the session and protects `/admin/**` (except `/admin/login`), redirecting to `/admin/login?next=…`.
- Both apps share the same Supabase project and users; because they are on different domains, a user logs in separately on each app.
- Custom SMTP: **Resend**, sender on a verified domain (e.g. `no-reply@spracing.com.ar`). Supabase's built-in mailer is only used locally (Mailpit/Inbucket via `supabase start`).

---

## 7. Plate handling

- Accepted formats (cars/pickups only):
  - Old: `ABC123` → `^[A-Z]{3}[0-9]{3}$`
  - Mercosur: `AB123CD` → `^[A-Z]{2}[0-9]{3}[A-Z]{2}$`
- Normalization: trim, uppercase, remove spaces, dashes, dots and any non-alphanumeric character.
- Invalid after normalization → rejected with an inline error ("Ingresá una patente válida, p. ej. AB123CD o ABC123").
- Single implementation in `@workspace/core` (TS) mirrored in SQL (`normalize_plate()` used by constraints and the RPC). Both covered by tests with the same fixtures.
- Canonical URL: `/historial/AB123CD`. Non-canonical input (e.g. `/historial/ab-123-cd`) redirects (308) to the canonical form.

---

## 8. Maps and business info

- **Public map:** Google Maps **Embed API** iframe in `place` mode (`q=place_id:…`), lazy-loaded, with a "Cómo llegar" button linking to Google Maps directions (`https://www.google.com/maps/dir/?api=1&destination=…&destination_place_id=…`).
- **Admin address input:** Places Autocomplete (New) via the Maps JavaScript API, restricted to Argentina, with session tokens. Saves formatted address, place_id, lat, lng.
- API keys restricted by HTTP referrer (both domains + localhost) and by API.
- Contact section shows: address + map, phone (`tel:`), WhatsApp button (`https://wa.me/<number>?text=<encoded message>`), weekly hours, and an "Abierto ahora / Cerrado" badge computed in AR time on the client (so cached pages stay correct).
- `LocalBusiness` JSON-LD (`AutoRepair` for SP Racing, `AutoPartsStore` for El Nuevo Palacio) generated from the same data.

---

## 9. Rendering, caching and SEO

- Landing pages: statically rendered; business info fetched with a cache tag and revalidated on demand (`revalidateTag`) when edited in that app's admin.
- `/historial/[plate]`: dynamic (always fresh). `robots: noindex, nofollow`.
- `/admin/**`: dynamic, `noindex`; disallowed in `robots.txt`.
- SEO basics per app: metadata, Open Graph image, `sitemap.xml` (landing only), `robots.txt`, canonical URLs, `lang="es-AR"`.
- No analytics.
- Images through `next/image`. Target Lighthouse (mobile) ≥ 90 in Performance, Accessibility, Best Practices and SEO for the landings **(builder call)**.

---

## 10. Linting, formatting and type checking

### 10.1 ESLint (flat config)

`@workspace/eslint-config` exports `base`, `next` and `react-internal` configs including:
- `@eslint/js` recommended, `typescript-eslint` (type-aware), `eslint-config-next` (core-web-vitals), `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier` (last).
- `@shadcn/lint`, all rules as **error**:
  - `shadcn/no-restyle` (with contracts for shared components as needed)
  - `shadcn/no-arbitrary-values`
  - `shadcn/no-raw-colors`
  - `shadcn/no-unknown-classes` (pointed at the Tailwind v4 entry in `packages/ui`)
  - `shadcn/no-inline-styles`
  - `shadcn/require-static-classes`
- `settings.shadcn.ui` set to the `@workspace/ui/components` import path.
- Every rule is `error`; zero warnings policy (`--max-warnings=0`).

### 10.2 Prettier

`@workspace/prettier-config` **(builder call: values follow the shadcn monorepo template)**: `semi: false`, `singleQuote: false`, `trailingComma: "es5"`, `tabWidth: 2`, `printWidth: 80`, `endOfLine: "lf"`, plugin `prettier-plugin-tailwindcss` (configured with the Tailwind v4 stylesheet and `cn`/`cva` functions).

### 10.3 Enforcement

- **Pre-commit:** Husky + lint-staged → Prettier `--write` and ESLint `--fix` on staged files.
- **CI (GitHub Actions, every PR and push to `main`):** `format:check`, `lint`, `typecheck`, `test` (Vitest), `build`, and an E2E job (Playwright) — all must pass.
- Turborepo tasks: `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `format`, `format:check`.

---

## 11. Testing

- **Unit (Vitest):** plate normalization/validation, date helpers ("open now", overdue), zod schemas, data mappers. SQL `normalize_plate()` verified against the same fixtures (e.g. via a Supabase test or pgTAP) **(builder call)**.
- **E2E (Playwright)** against a local Supabase (`supabase start`, seeded), reading OTP codes from the local mail catcher:
  1. Public plate lookup: found, not found, invalid, non-canonical redirect.
  2. Login with email code (both apps).
  3. Register a visit for a new vehicle and for an existing vehicle; it appears on the public page without internal note/mechanic names.
  4. Edit business contact info and hours; landing reflects it.
- Run in CI on every PR.

---

## 12. Environments and configuration

| Env | Supabase | Apps |
|---|---|---|
| Local | `supabase start` (Docker) | `pnpm dev` (both apps, different ports) |
| Preview | Supabase Cloud project (shared) **(builder call: a separate staging project is recommended later)** | Vercel preview deployments |
| Production | Supabase Cloud project | Vercel production, custom domains |

Environment variables (per app, validated at startup with zod):
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (anon/publishable)
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (referrer-restricted; Embed + Maps JS/Places)
- `NEXT_PUBLIC_SITE_URL` (own canonical URL)
- `NEXT_PUBLIC_RELATED_SITE_URL` (the other app's URL, for the cross-link)

No service-role key in the apps. SMTP credentials live only in Supabase project settings.

Migrations are applied with the Supabase CLI (`supabase db push`), manually for now **(builder call)**.

### 12.1 Deployment

- Two Vercel projects from the same repo with root directories `apps/spracing` and `apps/elnuevopalacio`, using Turborepo's ignored-build-step so each deploys only when it or its dependencies change.
- Domains: one per app (e.g. `spracing.com.ar`, `elnuevopalacio.com.ar` — final names TBD).

---

## 13. Constraints and assumptions

- Google Maps Platform requires a billing account; expected usage stays within the free monthly credit (Embed is free; Autocomplete only used in admin).
- Resend free tier (~3,000 emails/month) is ample for staff logins; requires DNS verification of the sender domain.
- Every history is effectively public to anyone who knows a plate; acceptable because no personal data is stored.
- Odometer readings lower than a previous visit are allowed (odometer replacement) but the form shows a warning **(builder call)**.

---

## 14. Open items (owner to provide before implementation)

1. Logo files and brand colors for both businesses.
2. Real services lists for both landings and the one-line "related services" pitch for each.
3. Final domain names.
4. Initial contact data (can also be entered via admin after launch).
5. Initial user accounts (emails + display names).
