import { normalizePlate } from "@workspace/core"
import { createServerClient } from "@workspace/supabase/server"
import {
  VEHICLES_PAGE_SIZE,
  type VehicleDetail,
  type VehicleDetailVisit,
  type VehicleDetailVisitItem,
  type VehicleFormInitialData,
  type VehicleListItem,
  type VehicleListResult,
  type VehicleMakeOption,
  type VehicleSortDir,
  parseVehiclesListParams,
  resolveVehicleMakeName,
} from "@/lib/vehicles"

function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  )
}

function compareStrings(a: string, b: string): number {
  return a.localeCompare(b, "es-AR", { sensitivity: "base" })
}

function compareNullableStrings(
  a: string | null,
  b: string | null,
  dir: VehicleSortDir
): number {
  if (!a && !b) {
    return 0
  }
  if (!a) {
    return 1
  }
  if (!b) {
    return -1
  }
  const cmp = a.localeCompare(b)
  return dir === "asc" ? cmp : -cmp
}

function compareNullableNumbers(
  a: number | null,
  b: number | null,
  dir: VehicleSortDir
): number {
  if (a === null && b === null) {
    return 0
  }
  if (a === null) {
    return 1
  }
  if (b === null) {
    return -1
  }
  return dir === "asc" ? a - b : b - a
}

/**
 * Loads active vehicle makes ordered by `sort_order, name`.
 * When `includeMakeId` is provided and refers to an archived make, includes it too
 * so existing vehicles preserve their selected make when edited.
 */
export async function loadVehicleMakes(
  includeMakeId?: string
): Promise<VehicleMakeOption[]> {
  if (!hasSupabaseEnv()) {
    return []
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from("vehicle_makes")
    .select("id, name, is_locked, archived_at, sort_order")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })

  if (error) {
    throw new Error(`Failed to load vehicle makes: ${error.message}`)
  }

  return (data ?? [])
    .filter((row) => row.archived_at === null || row.id === includeMakeId)
    .map((row) => ({
      id: row.id,
      name: row.name,
      is_locked: row.is_locked,
      archived_at: row.archived_at,
    }))
}

/**
 * Loads searchable, sortable, paginated active vehicles for `/admin/vehiculos`.
 */
export async function loadVehiclesList(rawParams: {
  q?: string | string[]
  sort?: string | string[]
  dir?: string | string[]
  page?: string | string[]
}): Promise<VehicleListResult> {
  const { query, sort, dir, page } = parseVehiclesListParams(rawParams)

  if (!hasSupabaseEnv()) {
    return {
      items: [],
      totalCount: 0,
      filteredCount: 0,
      page: 1,
      pageSize: VEHICLES_PAGE_SIZE,
      totalPages: 1,
      query,
      sort,
      dir,
    }
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase
    .from("vehicles")
    .select(
      "id, plate, make_other, model, version, year, created_at, vehicle_makes(name, is_locked), visits(visit_date, odometer_km, next_service_date, next_service_km, created_at)"
    )
    .is("deleted_at", null)

  if (error) {
    throw new Error(`Failed to load vehicles list: ${error.message}`)
  }

  const allItems: Array<VehicleListItem & { createdAt: string }> = (
    data ?? []
  ).map((row) => {
    const makeName = resolveVehicleMakeName(row.vehicle_makes, row.make_other)
    const visitsList = row.visits ?? []
    const latestVisit = visitsList.reduce<{
      visit_date: string
      odometer_km: number
      next_service_date: string | null
      next_service_km: number | null
      created_at: string
    } | null>((best, current) => {
      if (!best) {
        return current
      }
      if (current.visit_date > best.visit_date) {
        return current
      }
      if (
        current.visit_date === best.visit_date &&
        current.created_at > best.created_at
      ) {
        return current
      }
      return best
    }, null)

    return {
      id: row.id,
      plate: row.plate,
      make: makeName,
      model: row.model,
      version: row.version,
      year: row.year,
      lastVisitDate: latestVisit?.visit_date ?? null,
      lastOdometerKm: latestVisit?.odometer_km ?? null,
      nextServiceDate: latestVisit?.next_service_date ?? null,
      nextServiceKm: latestVisit?.next_service_km ?? null,
      createdAt: row.created_at,
    }
  })

  const normalizedQuery = normalizePlate(query)
  const lowerQuery = query.toLowerCase()

  const filtered = query
    ? allItems.filter((item) => {
        if (normalizedQuery && item.plate.includes(normalizedQuery)) {
          return true
        }
        const haystack = [item.make, item.model, item.version ?? ""]
          .join(" ")
          .toLowerCase()
        return haystack.includes(lowerQuery)
      })
    : allItems

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0
    switch (sort) {
      case "last_visit":
        cmp = compareNullableStrings(a.lastVisitDate, b.lastVisitDate, dir)
        if (cmp === 0) {
          cmp = b.createdAt.localeCompare(a.createdAt)
        }
        break
      case "plate":
        cmp =
          dir === "asc"
            ? compareStrings(a.plate, b.plate)
            : compareStrings(b.plate, a.plate)
        break
      case "vehicle": {
        const aLabel = `${a.make} ${a.model} ${a.version ?? ""}`
        const bLabel = `${b.make} ${b.model} ${b.version ?? ""}`
        cmp =
          dir === "asc"
            ? compareStrings(aLabel, bLabel)
            : compareStrings(bLabel, aLabel)
        break
      }
      case "last_km":
        cmp = compareNullableNumbers(a.lastOdometerKm, b.lastOdometerKm, dir)
        break
      case "next_service":
        cmp = compareNullableStrings(a.nextServiceDate, b.nextServiceDate, dir)
        break
    }

    if (cmp !== 0) {
      return cmp
    }
    return compareStrings(a.plate, b.plate)
  })

  const filteredCount = sorted.length
  const totalPages = Math.max(1, Math.ceil(filteredCount / VEHICLES_PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const offset = (safePage - 1) * VEHICLES_PAGE_SIZE
  const paginated = sorted
    .slice(offset, offset + VEHICLES_PAGE_SIZE)
    .map((item) => ({
      id: item.id,
      plate: item.plate,
      make: item.make,
      model: item.model,
      version: item.version,
      year: item.year,
      lastVisitDate: item.lastVisitDate,
      lastOdometerKm: item.lastOdometerKm,
      nextServiceDate: item.nextServiceDate,
      nextServiceKm: item.nextServiceKm,
    }))

  return {
    items: paginated,
    totalCount: allItems.length,
    filteredCount,
    page: safePage,
    pageSize: VEHICLES_PAGE_SIZE,
    totalPages,
    query,
    sort,
    dir,
  }
}

/**
 * Loads full internal vehicle detail and visit timeline for `/admin/vehiculos/[patente]`.
 */
export async function loadVehicleDetailByPlate(
  canonicalPlate: string
): Promise<VehicleDetail | null> {
  if (!hasSupabaseEnv()) {
    return null
  }

  const supabase = await createServerClient()
  const { data: vehicle, error: vehicleError } = await supabase
    .from("vehicles")
    .select(
      "id, plate, make_id, make_other, model, version, year, vin, engine, created_at, updated_at, created_by, updated_by, vehicle_makes(name, is_locked)"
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

  const { data: visitsData, error: visitsError } = await supabase
    .from("visits")
    .select(
      "id, visit_date, odometer_km, next_service_date, next_service_km, internal_note, created_at, updated_at, created_by, updated_by, visit_items(id, position, description, parts, work_categories(name)), visit_mechanics(profile_id)"
    )
    .eq("vehicle_id", vehicle.id)
    .is("deleted_at", null)
    .order("visit_date", { ascending: false })
    .order("created_at", { ascending: false })

  if (visitsError) {
    throw new Error(
      `Failed to load visits for "${canonicalPlate}": ${visitsError.message}`
    )
  }

  const rawVisits = visitsData ?? []

  const profileIds = new Set<string>()
  if (vehicle.created_by) {
    profileIds.add(vehicle.created_by)
  }
  if (vehicle.updated_by) {
    profileIds.add(vehicle.updated_by)
  }
  for (const visit of rawVisits) {
    if (visit.created_by) {
      profileIds.add(visit.created_by)
    }
    if (visit.updated_by) {
      profileIds.add(visit.updated_by)
    }
    const mechRows = visit.visit_mechanics ?? []
    for (const mech of mechRows) {
      if (mech.profile_id) {
        profileIds.add(mech.profile_id)
      }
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

  const visits: VehicleDetailVisit[] = rawVisits.map((visit) => {
    const rawItems = visit.visit_items ?? []
    const sortedItems = [...rawItems].sort((a, b) => a.position - b.position)
    const items: VehicleDetailVisitItem[] = sortedItems.map((item) => ({
      id: item.id,
      categoryName: item.work_categories?.name ?? "Sin categoría",
      description: item.description,
      parts: item.parts,
    }))

    const mechRows = visit.visit_mechanics ?? []
    const mechanics = mechRows
      .map((row) => profileNames.get(row.profile_id))
      .filter((name): name is string => Boolean(name))

    return {
      id: visit.id,
      visitDate: visit.visit_date,
      odometerKm: visit.odometer_km,
      nextServiceDate: visit.next_service_date,
      nextServiceKm: visit.next_service_km,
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
    }
  })

  const latestVisit = visits[0] ?? null
  const nextService =
    latestVisit &&
    (latestVisit.nextServiceDate !== null || latestVisit.nextServiceKm !== null)
      ? {
          date: latestVisit.nextServiceDate,
          km: latestVisit.nextServiceKm,
        }
      : null

  return {
    id: vehicle.id,
    plate: vehicle.plate,
    makeId: vehicle.make_id,
    makeName: resolveVehicleMakeName(vehicle.vehicle_makes, vehicle.make_other),
    makeOther: vehicle.make_other,
    model: vehicle.model,
    version: vehicle.version,
    year: vehicle.year,
    vin: vehicle.vin,
    engine: vehicle.engine,
    createdByName: vehicle.created_by
      ? (profileNames.get(vehicle.created_by) ?? null)
      : null,
    updatedByName: vehicle.updated_by
      ? (profileNames.get(vehicle.updated_by) ?? null)
      : null,
    createdAt: vehicle.created_at,
    updatedAt: vehicle.updated_at,
    nextService,
    visits,
  }
}

/**
 * Loads editable vehicle fields and available makes for `/admin/vehiculos/[patente]/editar`.
 */
export async function loadVehicleForEditByPlate(
  canonicalPlate: string
): Promise<{
  vehicle: VehicleFormInitialData
  makes: VehicleMakeOption[]
} | null> {
  if (!hasSupabaseEnv()) {
    return null
  }

  const supabase = await createServerClient()
  const { data: vehicle, error } = await supabase
    .from("vehicles")
    .select("id, plate, make_id, make_other, model, version, year, vin, engine")
    .eq("plate", canonicalPlate)
    .is("deleted_at", null)
    .maybeSingle()

  if (error) {
    throw new Error(
      `Failed to load vehicle for edit "${canonicalPlate}": ${error.message}`
    )
  }

  if (!vehicle) {
    return null
  }

  const makes = await loadVehicleMakes(vehicle.make_id)

  return {
    vehicle: {
      id: vehicle.id,
      plate: vehicle.plate,
      makeId: vehicle.make_id,
      makeOther: vehicle.make_other,
      model: vehicle.model,
      version: vehicle.version,
      year: vehicle.year,
      vin: vehicle.vin,
      engine: vehicle.engine,
    },
    makes,
  }
}
