# jpstanicio — App Flow

> Status: Approved · Last updated: 2026-12-13
> Companion document: [TECHNICAL-REQUIREMENTS.md](./TECHNICAL-REQUIREMENTS.md)

UI copy below is indicative Spanish (es-AR); final copy may be polished during design. Items marked **(builder call)** were not explicitly decided by the product owner.

---

## 1. Personas

| Persona | App(s) | Auth | Goal |
|---|---|---|---|
| **Visitante** — prospective customer | both | none | Learn what the business does, where it is, when it's open, and how to contact it |
| **Cliente** — car owner | spracing | none | See their car's history at SP Racing and when the next service is due |
| **Comprador** — prospective buyer of a used car | spracing | none | Verify what work SP Racing did on a car, usually via a link sent by the seller |
| **Usuario** — staff (mechanics, store staff, owner) | both | email code | Register shop visits (spracing) and keep contact info current (both). All users have identical permissions |

---

## 2. User stories

### 2.1 Public — both apps

- **US-01** As a visitante, I want to see what the business offers at a glance (hero + services) so I can decide if it fits my need.
- **US-02** As a visitante, I want to see the location on a map and open directions in Google Maps.
- **US-03** As a visitante, I want to see opening hours and whether it's open right now.
- **US-04** As a visitante, I want to call or message on WhatsApp with one tap (message prefilled).
- **US-05** As a visitante, I want to discover the related business (shop ↔ parts store) and visit its site.
- **US-06** As a visitante, I want to switch between light and dark mode.

### 2.2 Public — spracing only

- **US-10** As a cliente, I want to type my plate in the landing hero and see my car's full history at SP Racing.
- **US-11** As a cliente, I want to see when my next service is due (km and/or date) and whether it's overdue.
- **US-12** As a cliente selling my car, I want to share a link to the history with a buyer.
- **US-13** As a comprador, I want to open a shared link and see date, km, work done and parts replaced for each visit, without signing in.
- **US-14** As a cliente, if I mistype the plate or the car has no records, I want a clear message and a way to contact the shop.

### 2.3 Staff — both apps

- **US-20** As a usuario, I want to log in with a code sent to my email (no password).
- **US-21** As a usuario, I want to edit the business address (with Google Places search), phone, WhatsApp number and prefilled message, and weekly opening hours (including closed days and split shifts), and see it reflected on the landing.
- **US-22** As a usuario, I want to change my display name (it appears in visit records) **(builder call)**.
- **US-23** As a usuario, I want to log out and toggle light/dark mode.

### 2.4 Staff — spracing only

- **US-30** As a usuario, I want a dashboard with KPIs (visits today/week/month, distinct vehicles), visits over time, top work categories, top makes/models, recent visits and upcoming/overdue services.
- **US-31** As a usuario, I want to type a plate and press "Registrar visita" to start recording work immediately.
- **US-32** As a usuario, if the plate is new, I want to register the vehicle (make, model, version, year, optional VIN/engine) as part of the same flow.
- **US-33** As a usuario, I want to record a visit: date (default today, can be back-dated), odometer km, one or more work items (category + description + parts), the mechanic(s) who did it, optional next service (km and/or date), and an internal note.
- **US-34** As a usuario, I want to open a vehicle and see its full history including internal notes and who did each job.
- **US-35** As a usuario, I want to edit or delete any visit or vehicle (deletes are recoverable by an admin in the database).
- **US-36** As a usuario, I want to browse/search all vehicles **(builder call)**.
- **US-37** As a usuario, I want to add, rename, reorder and archive work categories.
- **US-38** As a usuario, I want to add, rename, reorder and archive vehicle makes.

---

## 3. Site maps

### 3.1 spracing

```mermaid
flowchart TD
  L["/ Landing"] -->|plate search| H["/historial/[patente]"]
  L -->|footer 'Acceso personal'| LG["/admin/login"]
  L -->|Servicios relacionados| ENP["elnuevopalacio /"]
  LG -->|code verified| D["/admin Dashboard"]
  D -->|Registrar visita, known plate| NV["/admin/visitas/nueva?patente=X"]
  D -->|Registrar visita, new plate| VN["/admin/vehiculos/nuevo?patente=X"]
  VN -->|saved| NV
  NV -->|saved| VD["/admin/vehiculos/[patente]"]
  D -->|recent visit| VI["/admin/visitas/[id]"]
  D -->|upcoming service| VD
  D --> VL["/admin/vehiculos"]
  VL --> VD
  VD --> VI
  VD -->|Ver página pública| H
  VI -->|Editar| VE["/admin/visitas/[id]/editar"]
  VD -->|Editar vehículo| VEE["/admin/vehiculos/[patente]/editar"]
  D --> C["/admin/categorias"]
  D --> M["/admin/marcas"]
  D --> N["/admin/negocio"]
  D --> A["/admin/cuenta"]
```

### 3.2 elnuevopalacio

```mermaid
flowchart TD
  L["/ Landing"] -->|footer 'Acceso personal'| LG["/admin/login"]
  L -->|Servicios relacionados| SPR["spracing /"]
  LG -->|code verified| N["/admin → redirects to /admin/negocio"]
  N --> A["/admin/cuenta"]
```

---

## 4. Screens — public

### 4.1 Landing (both apps, shared structure)

Single scrolling page; header nav anchors scroll to sections. Sections are built from Watermelon UI blocks composed with ReUI components (see §9).

```text
┌──────────────────────────────────────────────────────────┐
│ [Logo]        Servicios  Ubicación  Contacto   [☾/☀]     │  sticky header (mobile: menu sheet)
├──────────────────────────────────────────────────────────┤
│ HERO                                                     │
│  Headline + subheadline                                  │
│  spracing:  [ Patente: AB123CD        ][Consultar]       │  "Consultá el historial de tu vehículo"
│             [WhatsApp]                                   │
│  elnuevopalacio: [Consultá por repuestos (WhatsApp)]     │
├──────────────────────────────────────────────────────────┤
│ SERVICIOS — grid of cards (icon, title, short text)      │
├──────────────────────────────────────────────────────────┤
│ UBICACIÓN — map embed | address + [Cómo llegar]          │
├──────────────────────────────────────────────────────────┤
│ CONTACTO — phone · WhatsApp · hours table + badge        │
│            "Abierto ahora" / "Cerrado · abre lun 8:00"   │
├──────────────────────────────────────────────────────────┤
│ SERVICIOS RELACIONADOS — card: other brand logo,         │
│   one-line pitch, [Visitar]                              │
├──────────────────────────────────────────────────────────┤
│ FOOTER — logo, address, phone, link to other site,       │
│   "Acceso personal" (→ /admin/login), ©                  │
└──────────────────────────────────────────────────────────┘
```

Behaviors:
- Plate search (spracing): validates on submit; invalid → inline error under the input, no navigation. Valid → navigate to `/historial/<NORMALIZED>`.
- WhatsApp button opens `wa.me` with the prefilled message from admin settings.
- Phone is a `tel:` link. On desktop it also shows the number as text.
- Hours: each weekday with its ranges (e.g. "8:00–12:00 · 14:00–18:00") or "Cerrado"; today's row highlighted.
- If any contact field is empty (not yet configured), that element is hidden, never broken.
- "Acceso personal" is a discreet footer link **(builder call)**.

### 4.2 Vehicle history — `/historial/[patente]` (spracing)

```text
┌──────────────────────────────────────────────────────────┐
│ [Logo SP Racing]                         [☾/☀]           │
├──────────────────────────────────────────────────────────┤
│  ┌─────────────┐  Volkswagen Gol Trend 1.6 · 2017        │
│  │  AB 123 CD  │  (plate rendered like an AR plate)      │
│  └─────────────┘                    [Compartir]          │
│  [ Consultar otra patente: ________ ][Buscar]            │
├──────────────────────────────────────────────────────────┤
│  PRÓXIMO SERVICE                                         │
│  📅 15/03/2027  ·  🛣 95.000 km      [Vencido] if past   │
├──────────────────────────────────────────────────────────┤
│  HISTORIAL (n visitas)                                   │
│  ● 12/11/2026 · 85.230 km                                │
│    [Cambio de aceite y filtros] [Frenos]                 │
│    – Cambio de aceite 5W30 sintético y filtros           │
│      Repuestos: Filtro aceite, filtro aire               │
│    – Pastillas delanteras                                │
│      Repuestos: Pastillas Fras-le                        │
│  ● 03/06/2026 · 76.900 km                                │
│    ...                                                   │
├──────────────────────────────────────────────────────────┤
│  CTA: "¿Te toca el service?" [WhatsApp]                  │
│  Footer (same as landing)                                │
└──────────────────────────────────────────────────────────┘
```

States:
- **Found:** as above. "Próximo service" card shows only if the most recent visit has next-service km and/or date; "Vencido" badge when the date is before today.
- **Not found** (valid plate, no records): "No encontramos registros para AB123CD en SP Racing." + WhatsApp CTA + search again.
- **Invalid plate in URL:** "La patente ingresada no es válida" + search box.
- **Non-canonical URL:** redirect to canonical (no visible state).
- **Error** (backend unavailable): friendly retry message.
- Never shown: owner data (none exists), internal notes, mechanic names, VIN/engine, edit history.
- "Compartir": native share sheet when available, otherwise copies the link with a "Link copiado" toast.
- Print-friendly: printing hides header/CTA/footer chrome and shows plate, vehicle, next service and visits.

---

## 5. Screens — authentication (both apps, shared package)

### 5.1 Login — `/admin/login`

Two steps on the same screen, branded per app:

```text
Step 1                              Step 2
┌────────────────────────────┐      ┌────────────────────────────┐
│ [Logo]                     │      │ [Logo]                     │
│ Ingresá a tu cuenta        │      │ Revisá tu email            │
│ Email [______________]     │  →   │ Enviamos un código a       │
│ [Enviar código]            │      │ juan@…  (Cambiar email)    │
│                            │      │ [ _ _ _ _ _ _ ]  (InputOTP) │
└────────────────────────────┘      │ [Ingresar]                 │
                                    │ Reenviar código (60s)      │
                                    └────────────────────────────┘
```

- Step 1 always proceeds to step 2 with the same message, whether or not the email exists (no enumeration).
- Step 2: 6-digit code; auto-submit when complete; errors: "Código incorrecto o vencido". Resend enabled after a 60 s countdown.
- On success → `next` param or `/admin`.
- Authenticated users visiting `/admin/login` are redirected to `/admin`.
- Session expiry while in admin → redirect to login with `next`.

---

## 6. Screens — staff, spracing

### 6.1 Admin shell (shared layout for all `/admin/**` screens)

- **Desktop:** left sidebar — Inicio, Vehículos, Categorías, Marcas, Negocio; bottom: user menu (display name → Mi cuenta, theme toggle, Ver sitio, Cerrar sesión).
- **Mobile:** top bar with logo + menu button opening a sheet with the same items.
- Equal priority for phone and desktop: all screens fully responsive; touch targets ≥ 44 px.
- Toasts for success/error after mutations.

### 6.2 Dashboard — `/admin`

```text
┌──────────────────────────────────────────────────────────┐
│ Inicio                                                   │
│ [ Patente ____________ ][ Registrar visita ]  (InputGroup)│
├──────────────────────────────────────────────────────────┤
│ [Hoy: 4] [Semana: 18] [Mes: 63] [Vehículos (mes): 51]    │ KPI cards
├───────────────────────────────┬──────────────────────────┤
│ Visitas (bar chart)           │ Trabajos más frecuentes  │
│ [30 días | Semanas | Meses]   │ (bar/donut by category)  │
├───────────────────────────────┼──────────────────────────┤
│ Próximos services             │ Marcas/modelos más       │
│ AB123CD · Gol · 20/12 [Vence] │ atendidos                │
│ AC456DE · Corsa · 02/12 [Venc.]│                         │
├───────────────────────────────┴──────────────────────────┤
│ Últimas visitas (10) — date · plate · vehicle · chips →  │
└──────────────────────────────────────────────────────────┘
```

- **Registrar visita:** validates the plate; invalid → inline error. Valid + vehicle exists → 6.4 Nueva visita. Valid + unknown → 6.3 Nuevo vehículo (plate prefilled), then 6.4.
- Upcoming services: latest visit's next-service date within 30 days or overdue; overdue first, flagged "Vencido"; row → vehicle detail.
- Recent visits row → visit detail.
- Empty states (launch day): charts show "Todavía no hay visitas registradas" with a pointer to the plate input.
- Period selectors on "Trabajos más frecuentes" and "Marcas/modelos" (este mes / 3 meses / año / todo) **(builder call)**.

### 6.3 New vehicle — `/admin/vehiculos/nuevo?patente=X`

Fields: Patente (prefilled, editable, validated), Marca (select from preset list; "Otra" reveals a text field), Modelo (required), Versión (optional), Año (required), VIN (optional), Motor (optional).
Actions: **Guardar y registrar visita** (→ 6.4) · Cancelar (→ back).
Duplicate plate (race condition) → message with link to the existing vehicle.

### 6.4 New visit — `/admin/visitas/nueva?patente=X`

```text
Vehículo: AB123CD · VW Gol Trend 2017 · último km: 76.900
Fecha [12/11/2026]   Kilometraje [85.230]  (warning if < last km)

Trabajos realizados
 ┌ Categoría [Cambio de aceite y filtros ▾]          [🗑]
 │ Descripción [______________________________]
 │ Repuestos   [______________________________]
 └
 [+ Agregar trabajo]

Mecánicos [Juan ✕] [+]          (multi-select of users; default: me)

Próximo service (opcional)
 Kilometraje [95.000]    Fecha [15/03/2027]

Nota interna (no se muestra al público) [__________]

[Guardar visita]  [Cancelar]
```

Validation: date required, not in the future; km required, integer ≥ 0; ≥ 1 work item, each with a category; ≥ 1 mechanic; next-service km (if set) > visit km; next-service date (if set) after the visit date.
On save → vehicle detail (6.6) with toast "Visita registrada" and a "Ver página pública" action.
Unsaved changes → confirm before leaving.

### 6.5 Vehicle list — `/admin/vehiculos` **(builder call)**

Searchable (plate, make, model), sortable table/cards: plate · make/model/year · last visit date · last km · next service. Pagination. Row → 6.6. Button "Nuevo vehículo" (→ 6.3 without prefill).

### 6.6 Vehicle detail — `/admin/vehiculos/[patente]`

- Header: plate badge, make/model/version/year, VIN, engine; actions: Registrar visita (→ 6.4), Editar vehículo, Ver página pública, Eliminar.
- Next service card (same rule as public).
- Visit timeline (newest first), like the public page **plus** internal note, mechanics, and "Creado por X · Editado por Y, fecha". Each visit → 6.7.
- Unknown/deleted plate → 404 state with "Registrar visita" for that plate.

### 6.7 Visit detail — `/admin/visitas/[id]` and edit `/admin/visitas/[id]/editar`

- Detail: all visit fields, audit info; actions: Editar, Eliminar, back to vehicle.
- Edit: same form as 6.4, prefilled.
- **Eliminar** (visit or vehicle): confirmation dialog ("La visita dejará de verse en el historial público"). Soft delete; afterwards redirect (visit → vehicle detail; vehicle → vehicle list) with toast.

### 6.8 Edit vehicle — `/admin/vehiculos/[patente]/editar`

Same form as 6.3. Changing the plate changes the public URL (old link stops working) — show a warning when the plate field is modified.

### 6.9 Work categories — `/admin/categorias`

List with drag-to-reorder **(builder call)** or order field; inline rename; "Nueva categoría"; "Archivar"/"Restaurar" (archived ones are hidden from the visit form but kept on past visits). Names must be unique.

### 6.10 Vehicle makes — `/admin/marcas`

Same pattern as `/admin/categorias`: list of brands common in Argentina with drag-to-reorder **(builder call)** or order field, inline rename, "Nueva marca", and "Archivar"/"Restaurar" (archived makes stay on existing vehicles and are hidden from pickers). Names must be unique; the fallback "Otra" option is locked (cannot be renamed or archived).

---

## 7. Screens — staff, both apps

### 7.1 Business info — `/admin/negocio`

```text
Datos de contacto — SP Racing
 Dirección  [ Buscar dirección… (Google Places autocomplete) ]
            preview: small embedded map of the selected place
 Teléfono   [+54 ...]
 WhatsApp   [+54 9 ...]
 Mensaje predeterminado de WhatsApp [Hola! Quería consultar por…]

Horarios
 Lunes     [✓ Abierto]  08:00–12:00  [🗑]  14:00–18:00 [🗑]  [+ franja]
 ...
 Domingo   [  Cerrado]
 [Copiar lunes a todos los días hábiles]   (builder call)

[Guardar cambios]
```

- Each app edits **its own** business only.
- Validation: phone/WhatsApp as valid AR numbers; time ranges with closes > opens and no overlaps.
- On save → toast "Datos actualizados" and the landing is revalidated immediately.

### 7.2 My account — `/admin/cuenta` **(builder call)**

Display name (editable), email (read-only), Cerrar sesión.

### 7.3 elnuevopalacio admin shell

Same shell as 6.1 with only: Negocio, plus user menu (Mi cuenta, theme, Ver sitio, Cerrar sesión). `/admin` redirects to `/admin/negocio`.

---

## 8. Key flows

### 8.1 Public history lookup

```mermaid
flowchart TD
  A["Landing hero: types plate"] --> B{"Valid format?"}
  B -- no --> C["Inline error, stays on landing"]
  B -- yes --> D["/historial/NORMALIZED"]
  D --> E{"Vehicle found?"}
  E -- yes --> F["Vehicle header + Próximo service + timeline"]
  F --> G["Compartir → share sheet / copy link"]
  E -- no --> H["Sin registros + WhatsApp CTA + search again"]
```

### 8.2 Buyer opens a shared link

```mermaid
flowchart LR
  A["Seller taps Compartir"] --> B["Link sent via WhatsApp"]
  B --> C["Buyer opens /historial/AB123CD"]
  C --> D["Sees full public history, no login"]
  D --> E["Optional: landing via logo / contact shop"]
```

### 8.3 Staff login

```mermaid
sequenceDiagram
  actor U as Usuario
  participant App as /admin/login
  participant SB as Supabase Auth
  participant Mail as Email (Resend)
  U->>App: Enter email, "Enviar código"
  App->>SB: signInWithOtp(shouldCreateUser=false)
  SB->>Mail: 6-digit code (if user exists)
  App-->>U: Step 2 (same message either way)
  U->>App: Enter code
  App->>SB: verifyOtp
  SB-->>App: Session cookie
  App-->>U: Redirect to next or /admin
```

### 8.4 Register a visit

```mermaid
flowchart TD
  A["Dashboard: plate + Registrar visita"] --> B{"Valid format?"}
  B -- no --> C["Inline error"]
  B -- yes --> D{"Vehicle exists?"}
  D -- yes --> F["Nueva visita form"]
  D -- no --> E["Nuevo vehículo form (plate prefilled)"]
  E -- "Guardar y registrar visita" --> F
  F -- "Guardar visita" --> G["Vehicle detail + toast 'Visita registrada'"]
  G --> H["Public page updated immediately"]
```

### 8.5 Edit business info

```mermaid
flowchart LR
  A["/admin/negocio"] --> B["Search address (Places), edit phone/WhatsApp/hours"]
  B --> C["Guardar cambios"]
  C --> D["Validated + saved"]
  D --> E["Landing revalidated → shows new info"]
```

---

## 9. Cross-cutting UI rules

- Components: ReUI first, shadcn/ui (`base-vega`) as fallback, everywhere. Watermelon UI blocks are used only for the landing sections in 4.1 (built with ReUI components); `/historial`, login and admin screens use ReUI/shadcn components only. See TECHNICAL-REQUIREMENTS §3.4.

- Theme toggle available everywhere (header on public pages, user menu in admin).
- Plates always displayed in a recognizable AR plate style; Mercosur plates as `AB 123 CD`, old plates as `ABC 123`.
- All numbers/dates formatted es-AR.
- Loading: skeletons for dashboard widgets and history; buttons show pending state during Server Actions.
- Errors: inline field errors for validation; toast for server errors; full-page friendly error boundary per route group.
- 404 page per app, branded, linking back to the landing.
- Every destructive action requires confirmation.
