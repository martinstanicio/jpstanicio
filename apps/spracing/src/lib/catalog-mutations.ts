import { type CatalogItemInput, catalogItemSchema } from "@workspace/core"
import { createServerClient } from "@workspace/supabase/server"
import { revalidatePath } from "next/cache"
import {
  type ArchiveCatalogItemResult,
  type CatalogActionError,
  type CatalogItem,
  type CatalogTable,
  type CreateCatalogItemResult,
  type RenameCatalogItemResult,
  type ReorderCatalogItemsResult,
  type RestoreCatalogItemResult,
  normalizeCatalogName,
} from "@/lib/catalog"

type SupabaseServerClient = Awaited<ReturnType<typeof createServerClient>>

type CatalogDbRow = {
  id: string
  name: string
  sort_order: number
  is_locked?: boolean
  archived_at: string | null
}

type DbError = {
  code?: string
  message: string
}

type CatalogCopy = {
  duplicateError: string
  duplicateArchivedError: string
  notFoundError: string
  createError: string
  renameError: string
  archiveError: string
  restoreError: string
  reorderError: string
  loadError: string
}

const CATALOG_COPY: Record<CatalogTable, CatalogCopy> = {
  work_categories: {
    duplicateError: "Ya existe una categoría con ese nombre.",
    duplicateArchivedError:
      "Ya existe una categoría archivada con ese nombre. Podés restaurarla desde la pestaña Archivados.",
    notFoundError: "No encontramos la categoría.",
    createError: "No pudimos crear la categoría. Intentá de nuevo.",
    renameError: "No pudimos renombrar la categoría. Intentá de nuevo.",
    archiveError: "No pudimos archivar la categoría. Intentá de nuevo.",
    restoreError: "No pudimos restaurar la categoría. Intentá de nuevo.",
    reorderError:
      "No pudimos guardar el orden de las categorías. Intentá de nuevo.",
    loadError: "No pudimos verificar las categorías existentes.",
  },
  vehicle_makes: {
    duplicateError: "Ya existe una marca con ese nombre.",
    duplicateArchivedError:
      "Ya existe una marca archivada con ese nombre. Podés restaurarla desde la pestaña Archivados.",
    notFoundError: "No encontramos la marca.",
    createError: "No pudimos crear la marca. Intentá de nuevo.",
    renameError: "No pudimos renombrar la marca. Intentá de nuevo.",
    archiveError: "No pudimos archivar la marca. Intentá de nuevo.",
    restoreError: "No pudimos restaurar la marca. Intentá de nuevo.",
    reorderError:
      "No pudimos guardar el orden de las marcas. Intentá de nuevo.",
    loadError: "No pudimos verificar las marcas existentes.",
  },
}

function mapRowToCatalogItem(row: CatalogDbRow): CatalogItem {
  return {
    id: row.id,
    name: row.name,
    sortOrder: row.sort_order,
    isLocked: Boolean(row.is_locked),
    archivedAt: row.archived_at,
  }
}

function revalidateCatalogPaths(table: CatalogTable) {
  revalidatePath("/admin")
  if (table === "work_categories") {
    revalidatePath("/admin/categorias")
    revalidatePath("/admin/visitas/nueva")
    revalidatePath("/admin/vehiculos")
    return
  }

  revalidatePath("/admin/marcas")
  revalidatePath("/admin/vehiculos")
  revalidatePath("/admin/vehiculos/nuevo")
}

async function requireAuthenticatedClient(): Promise<
  { ok: true; supabase: SupabaseServerClient } | CatalogActionError
> {
  const supabase = await createServerClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    return {
      ok: false,
      code: "AUTH",
      error: "Tu sesión expiró. Volvé a ingresar.",
    }
  }

  return { ok: true, supabase }
}

async function selectAllCatalogRows(
  supabase: SupabaseServerClient,
  table: CatalogTable
): Promise<{ data: CatalogDbRow[] | null; error: DbError | null }> {
  if (table === "vehicle_makes") {
    return supabase
      .from("vehicle_makes")
      .select("id, name, sort_order, is_locked, archived_at")
  }
  return supabase
    .from("work_categories")
    .select("id, name, sort_order, archived_at")
}

async function selectCatalogRowById(
  supabase: SupabaseServerClient,
  table: CatalogTable,
  id: string
): Promise<{ data: CatalogDbRow | null; error: DbError | null }> {
  if (table === "vehicle_makes") {
    return supabase
      .from("vehicle_makes")
      .select("id, name, sort_order, is_locked, archived_at")
      .eq("id", id)
      .maybeSingle()
  }
  return supabase
    .from("work_categories")
    .select("id, name, sort_order, archived_at")
    .eq("id", id)
    .maybeSingle()
}

async function insertCatalogRow(
  supabase: SupabaseServerClient,
  table: CatalogTable,
  values: { name: string; sort_order: number }
): Promise<{ data: CatalogDbRow | null; error: DbError | null }> {
  if (table === "vehicle_makes") {
    return supabase
      .from("vehicle_makes")
      .insert(values)
      .select("id, name, sort_order, is_locked, archived_at")
      .single()
  }
  return supabase
    .from("work_categories")
    .insert(values)
    .select("id, name, sort_order, archived_at")
    .single()
}

async function updateCatalogRow(
  supabase: SupabaseServerClient,
  table: CatalogTable,
  id: string,
  values: { name?: string; sort_order?: number; archived_at?: string | null }
): Promise<{ data: CatalogDbRow | null; error: DbError | null }> {
  if (table === "vehicle_makes") {
    return supabase
      .from("vehicle_makes")
      .update(values)
      .eq("id", id)
      .select("id, name, sort_order, is_locked, archived_at")
      .single()
  }
  return supabase
    .from("work_categories")
    .update(values)
    .eq("id", id)
    .select("id, name, sort_order, archived_at")
    .single()
}

function findDuplicateByName(
  rows: CatalogDbRow[],
  candidateName: string,
  excludeId?: string
): CatalogDbRow | undefined {
  const normalizedCandidate = normalizeCatalogName(candidateName)
  return rows.find(
    (row) =>
      row.id !== excludeId &&
      normalizeCatalogName(row.name) === normalizedCandidate
  )
}

/**
 * Creates a new catalog item in `work_categories` or `vehicle_makes`.
 */
export async function createCatalogItem(
  table: CatalogTable,
  input: CatalogItemInput
): Promise<CreateCatalogItemResult> {
  const parsed = catalogItemSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: parsed.error.issues[0]?.message ?? "Ingresá un nombre válido.",
    }
  }

  const auth = await requireAuthenticatedClient()
  if (!auth.ok) {
    return auth
  }

  const copy = CATALOG_COPY[table]
  const { data: existingRows, error: listError } = await selectAllCatalogRows(
    auth.supabase,
    table
  )

  if (listError) {
    return { ok: false, code: "UNKNOWN", error: copy.loadError }
  }

  const rows = existingRows ?? []
  const duplicate = findDuplicateByName(rows, parsed.data.name)
  if (duplicate) {
    return {
      ok: false,
      code: "DUPLICATE",
      error:
        duplicate.archived_at !== null
          ? copy.duplicateArchivedError
          : copy.duplicateError,
    }
  }

  const maxUnlockedSortOrder = rows
    .filter((row) => !row.is_locked)
    .reduce((max, row) => Math.max(max, row.sort_order), 0)

  const sortOrder = parsed.data.sortOrder ?? maxUnlockedSortOrder + 1

  const { data: inserted, error: insertError } = await insertCatalogRow(
    auth.supabase,
    table,
    {
      name: parsed.data.name,
      sort_order: sortOrder,
    }
  )

  if (insertError) {
    if (insertError.code === "23505") {
      return {
        ok: false,
        code: "DUPLICATE",
        error: copy.duplicateError,
      }
    }
    return { ok: false, code: "UNKNOWN", error: copy.createError }
  }

  if (!inserted) {
    return { ok: false, code: "UNKNOWN", error: copy.createError }
  }

  revalidateCatalogPaths(table)
  return { ok: true, item: mapRowToCatalogItem(inserted) }
}

/**
 * Renames a catalog item unless it is locked (e.g., `"Otra"` in `vehicle_makes`).
 */
export async function renameCatalogItem(
  table: CatalogTable,
  id: string,
  input: CatalogItemInput
): Promise<RenameCatalogItemResult> {
  const copy = CATALOG_COPY[table]
  if (!id.trim()) {
    return { ok: false, code: "NOT_FOUND", error: copy.notFoundError }
  }

  const parsed = catalogItemSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      error: parsed.error.issues[0]?.message ?? "Ingresá un nombre válido.",
    }
  }

  const auth = await requireAuthenticatedClient()
  if (!auth.ok) {
    return auth
  }

  const { data: target, error: targetError } = await selectCatalogRowById(
    auth.supabase,
    table,
    id
  )

  if (targetError) {
    return { ok: false, code: "UNKNOWN", error: copy.loadError }
  }

  if (!target) {
    return { ok: false, code: "NOT_FOUND", error: copy.notFoundError }
  }

  if (target.is_locked) {
    return {
      ok: false,
      code: "LOCKED",
      error: `La marca "${target.name}" está protegida y no se puede renombrar.`,
    }
  }

  const { data: existingRows, error: listError } = await selectAllCatalogRows(
    auth.supabase,
    table
  )

  if (listError) {
    return { ok: false, code: "UNKNOWN", error: copy.loadError }
  }

  const duplicate = findDuplicateByName(
    existingRows ?? [],
    parsed.data.name,
    id
  )
  if (duplicate) {
    return {
      ok: false,
      code: "DUPLICATE",
      error:
        duplicate.archived_at !== null
          ? copy.duplicateArchivedError
          : copy.duplicateError,
    }
  }

  const { data: updated, error: updateError } = await updateCatalogRow(
    auth.supabase,
    table,
    id,
    { name: parsed.data.name }
  )

  if (updateError) {
    if (updateError.code === "23505") {
      return {
        ok: false,
        code: "DUPLICATE",
        error: copy.duplicateError,
      }
    }
    return { ok: false, code: "UNKNOWN", error: copy.renameError }
  }

  if (!updated) {
    return { ok: false, code: "NOT_FOUND", error: copy.notFoundError }
  }

  revalidateCatalogPaths(table)
  return { ok: true, item: mapRowToCatalogItem(updated) }
}

/**
 * Archives a catalog item by setting `archived_at` (never hard-deletes).
 * Rejects locked items such as `"Otra"` in `vehicle_makes`.
 */
export async function archiveCatalogItem(
  table: CatalogTable,
  id: string
): Promise<ArchiveCatalogItemResult> {
  const copy = CATALOG_COPY[table]
  if (!id.trim()) {
    return { ok: false, code: "NOT_FOUND", error: copy.notFoundError }
  }

  const auth = await requireAuthenticatedClient()
  if (!auth.ok) {
    return auth
  }

  const { data: target, error: targetError } = await selectCatalogRowById(
    auth.supabase,
    table,
    id
  )

  if (targetError) {
    return { ok: false, code: "UNKNOWN", error: copy.loadError }
  }

  if (!target) {
    return { ok: false, code: "NOT_FOUND", error: copy.notFoundError }
  }

  if (target.is_locked) {
    return {
      ok: false,
      code: "LOCKED",
      error: `La marca "${target.name}" está protegida y no se puede archivar.`,
    }
  }

  if (target.archived_at !== null) {
    return { ok: true, id: target.id, archivedAt: target.archived_at }
  }

  const archivedAt = new Date().toISOString()
  const { error: updateError } = await updateCatalogRow(
    auth.supabase,
    table,
    id,
    { archived_at: archivedAt }
  )

  if (updateError) {
    return { ok: false, code: "UNKNOWN", error: copy.archiveError }
  }

  revalidateCatalogPaths(table)
  return { ok: true, id, archivedAt }
}

/**
 * Restores an archived catalog item by clearing `archived_at`.
 */
export async function restoreCatalogItem(
  table: CatalogTable,
  id: string
): Promise<RestoreCatalogItemResult> {
  const copy = CATALOG_COPY[table]
  if (!id.trim()) {
    return { ok: false, code: "NOT_FOUND", error: copy.notFoundError }
  }

  const auth = await requireAuthenticatedClient()
  if (!auth.ok) {
    return auth
  }

  const { data: target, error: targetError } = await selectCatalogRowById(
    auth.supabase,
    table,
    id
  )

  if (targetError) {
    return { ok: false, code: "UNKNOWN", error: copy.loadError }
  }

  if (!target) {
    return { ok: false, code: "NOT_FOUND", error: copy.notFoundError }
  }

  if (target.is_locked) {
    return {
      ok: false,
      code: "LOCKED",
      error: `La marca "${target.name}" está protegida.`,
    }
  }

  const { error: updateError } = await updateCatalogRow(
    auth.supabase,
    table,
    id,
    { archived_at: null }
  )

  if (updateError) {
    return { ok: false, code: "UNKNOWN", error: copy.restoreError }
  }

  revalidateCatalogPaths(table)
  return { ok: true, id }
}

/**
 * Updates `sort_order` sequentially according to `orderedIds`.
 * Safe for locked rows because only `sort_order` is modified.
 */
export async function reorderCatalogItems(
  table: CatalogTable,
  orderedIds: string[]
): Promise<ReorderCatalogItemsResult> {
  const copy = CATALOG_COPY[table]
  const cleanIds = orderedIds.map((id) => id.trim()).filter(Boolean)
  if (
    cleanIds.length === 0 ||
    new Set(cleanIds).size !== cleanIds.length ||
    cleanIds.length !== orderedIds.length
  ) {
    return {
      ok: false,
      code: "VALIDATION",
      error: copy.reorderError,
    }
  }

  const auth = await requireAuthenticatedClient()
  if (!auth.ok) {
    return auth
  }

  for (const [index, id] of cleanIds.entries()) {
    const sortOrder = index + 1
    const { error } =
      table === "vehicle_makes"
        ? await auth.supabase
            .from("vehicle_makes")
            .update({ sort_order: sortOrder })
            .eq("id", id)
        : await auth.supabase
            .from("work_categories")
            .update({ sort_order: sortOrder })
            .eq("id", id)

    if (error) {
      return { ok: false, code: "UNKNOWN", error: copy.reorderError }
    }
  }

  revalidateCatalogPaths(table)
  return { ok: true }
}
