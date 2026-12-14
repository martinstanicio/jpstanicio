import { createServerClient } from "@workspace/supabase/server"
import type { CatalogItem } from "@/lib/catalog"

function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  )
}

/**
 * Loads all work categories (active and archived) ordered by `sort_order, name`.
 */
export async function loadWorkCategoriesCatalog(): Promise<CatalogItem[]> {
  if (!hasSupabaseEnv()) {
    return []
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from("work_categories")
    .select("id, name, sort_order, archived_at")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })

  if (error) {
    throw new Error(`Failed to load work categories: ${error.message}`)
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    sortOrder: row.sort_order,
    isLocked: false,
    archivedAt: row.archived_at,
  }))
}

/**
 * Loads all vehicle makes (active and archived) ordered by `sort_order, name`.
 */
export async function loadVehicleMakesCatalog(): Promise<CatalogItem[]> {
  if (!hasSupabaseEnv()) {
    return []
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from("vehicle_makes")
    .select("id, name, sort_order, is_locked, archived_at")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })

  if (error) {
    throw new Error(`Failed to load vehicle makes: ${error.message}`)
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    sortOrder: row.sort_order,
    isLocked: row.is_locked,
    archivedAt: row.archived_at,
  }))
}
