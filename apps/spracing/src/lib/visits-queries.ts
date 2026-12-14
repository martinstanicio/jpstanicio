import { createServerClient } from "@workspace/supabase/server"
import { resolveVehicleMakeName } from "@/lib/vehicles"
import {
  type MechanicOption,
  type VisitDetail,
  type VisitDetailItem,
  type VisitVehicleContext,
  type WorkCategoryOption,
  isValidUuid,
} from "@/lib/visits"

function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  )
}

/**
 * Loads active work categories ordered by `sort_order, name`.
 * When `includeCategoryIds` is provided, also includes archived categories
 * referenced by the visit being edited so existing items remain editable.
 */
export async function loadWorkCategories(
  includeCategoryIds?: string[]
): Promise<WorkCategoryOption[]> {
  if (!hasSupabaseEnv()) {
    return []
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from("work_categories")
    .select("id, name, archived_at, sort_order")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })

  if (error) {
    throw new Error(`Failed to load work categories: ${error.message}`)
  }

  const includedSet = new Set(includeCategoryIds ?? [])
  return (data ?? [])
    .filter((row) => row.archived_at === null || includedSet.has(row.id))
    .map((row) => ({
      id: row.id,
      name: row.name,
      archived_at: row.archived_at,
    }))
}

/**
 * Loads staff profiles ordered alphabetically by display name for mechanic selection.
 */
export async function loadMechanics(): Promise<MechanicOption[]> {
  if (!hasSupabaseEnv()) {
    return []
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name")
    .order("display_name", { ascending: true })

  if (error) {
    throw new Error(`Failed to load mechanics: ${error.message}`)
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    displayName: row.display_name,
  }))
}

/**
 * Loads active vehicle context and latest recorded odometer for `/admin/visitas/nueva?patente=X`.
 */
export async function loadVisitVehicleContextByPlate(
  canonicalPlate: string
): Promise<VisitVehicleContext | null> {
  if (!hasSupabaseEnv()) {
    return null
  }

  const supabase = await createServerClient()
  const { data: vehicle, error: vehicleError } = await supabase
    .from("vehicles")
    .select(
      "id, plate, make_other, model, version, year, vehicle_makes(name, is_locked)"
    )
    .eq("plate", canonicalPlate)
    .is("deleted_at", null)
    .maybeSingle()

  if (vehicleError) {
    throw new Error(
      `Failed to load vehicle "${canonicalPlate}": ${vehicleError.message}`
    )
  }

  if (!vehicle) {
    return null
  }

  const { data: latestVisit, error: visitError } = await supabase
    .from("visits")
    .select("odometer_km, visit_date")
    .eq("vehicle_id", vehicle.id)
    .is("deleted_at", null)
    .order("visit_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (visitError) {
    throw new Error(
      `Failed to load latest visit for "${canonicalPlate}": ${visitError.message}`
    )
  }

  return {
    id: vehicle.id,
    plate: vehicle.plate,
    makeName: resolveVehicleMakeName(vehicle.vehicle_makes, vehicle.make_other),
    model: vehicle.model,
    version: vehicle.version,
    year: vehicle.year,
    lastOdometerKm: latestVisit?.odometer_km ?? null,
    lastVisitDate: latestVisit?.visit_date ?? null,
  }
}

/**
 * Loads full internal visit detail for `/admin/visitas/[id]` and `/admin/visitas/[id]/editar`.
 */
export async function loadVisitDetailById(
  visitId: string
): Promise<VisitDetail | null> {
  if (!hasSupabaseEnv() || !isValidUuid(visitId)) {
    return null
  }

  const supabase = await createServerClient()
  const { data: visit, error: visitError } = await supabase
    .from("visits")
    .select(
      "id, vehicle_id, visit_date, odometer_km, next_service_km, next_service_date, internal_note, created_at, updated_at, created_by, updated_by, vehicles(id, plate, make_other, model, version, year, deleted_at, vehicle_makes(name, is_locked)), visit_items(id, position, category_id, description, parts, work_categories(name)), visit_mechanics(profile_id)"
    )
    .eq("id", visitId)
    .is("deleted_at", null)
    .maybeSingle()

  if (visitError) {
    throw new Error(`Failed to load visit "${visitId}": ${visitError.message}`)
  }

  if (!visit) {
    return null
  }

  const vehicle = visit.vehicles
  if (!vehicle || vehicle.deleted_at !== null) {
    return null
  }

  const profileIds = new Set<string>()
  if (visit.created_by) {
    profileIds.add(visit.created_by)
  }
  if (visit.updated_by) {
    profileIds.add(visit.updated_by)
  }
  for (const mech of visit.visit_mechanics ?? []) {
    if (mech.profile_id) {
      profileIds.add(mech.profile_id)
    }
  }

  const profileNames = new Map<string, string>()
  if (profileIds.size > 0) {
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("id, display_name")
      .in("id", Array.from(profileIds))

    for (const profile of profilesData ?? []) {
      profileNames.set(profile.id, profile.display_name)
    }
  }

  const { data: otherVisits } = await supabase
    .from("visits")
    .select("id, odometer_km, visit_date, created_at")
    .eq("vehicle_id", vehicle.id)
    .is("deleted_at", null)
    .neq("id", visit.id)
    .order("visit_date", { ascending: false })
    .order("created_at", { ascending: false })

  const priorVisit = (otherVisits ?? []).find(
    (candidate) =>
      candidate.visit_date < visit.visit_date ||
      (candidate.visit_date === visit.visit_date &&
        candidate.created_at < visit.created_at)
  )

  const sortedItems = [...(visit.visit_items ?? [])].sort(
    (a, b) => a.position - b.position
  )
  const items: VisitDetailItem[] = sortedItems.map((item) => ({
    id: item.id,
    categoryId: item.category_id,
    categoryName: item.work_categories?.name ?? "Sin categoría",
    description: item.description,
    parts: item.parts,
  }))

  const mechanics = (visit.visit_mechanics ?? []).map((row) => ({
    id: row.profile_id,
    displayName: profileNames.get(row.profile_id) ?? "Mecánico",
  }))

  return {
    id: visit.id,
    vehicleId: vehicle.id,
    plate: vehicle.plate,
    makeName: resolveVehicleMakeName(vehicle.vehicle_makes, vehicle.make_other),
    model: vehicle.model,
    version: vehicle.version,
    year: vehicle.year,
    visitDate: visit.visit_date,
    odometerKm: visit.odometer_km,
    nextServiceKm: visit.next_service_km,
    nextServiceDate: visit.next_service_date,
    internalNote: visit.internal_note,
    items,
    mechanics,
    createdByName: visit.created_by
      ? (profileNames.get(visit.created_by) ?? null)
      : null,
    updatedByName: visit.updated_by
      ? (profileNames.get(visit.updated_by) ?? null)
      : null,
    createdAt: visit.created_at,
    updatedAt: visit.updated_at,
    previousOdometerKm: priorVisit?.odometer_km ?? null,
  }
}
