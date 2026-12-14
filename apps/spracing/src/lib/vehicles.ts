import { normalizePlate } from "@workspace/core"

export const VEHICLES_PAGE_SIZE = 20

export type VehicleSortField =
  "last_visit" | "plate" | "vehicle" | "last_km" | "next_service"

export type VehicleSortDir = "asc" | "desc"

export type VehicleMakeOption = {
  id: string
  name: string
  is_locked: boolean
  archived_at: string | null
}

export type VehicleFormInitialData = {
  id: string
  plate: string
  makeId: string
  makeOther: string | null
  model: string
  version: string | null
  year: number
  vin: string | null
  engine: string | null
}

export type VehicleListItem = {
  id: string
  plate: string
  make: string
  model: string
  version: string | null
  year: number
  lastVisitDate: string | null
  lastOdometerKm: number | null
  nextServiceDate: string | null
  nextServiceKm: number | null
}

export type VehicleListResult = {
  items: VehicleListItem[]
  totalCount: number
  filteredCount: number
  page: number
  pageSize: number
  totalPages: number
  query: string
  sort: VehicleSortField
  dir: VehicleSortDir
}

export type VehicleDetailVisitItem = {
  id: string
  categoryName: string
  description: string | null
  parts: string | null
}

export type VehicleDetailVisit = {
  id: string
  visitDate: string
  odometerKm: number
  nextServiceDate: string | null
  nextServiceKm: number | null
  internalNote: string | null
  items: VehicleDetailVisitItem[]
  mechanics: string[]
  createdByName: string | null
  updatedByName: string | null
  createdAt: string
  updatedAt: string
}

export type VehicleDetail = {
  id: string
  plate: string
  makeId: string
  makeName: string
  makeOther: string | null
  model: string
  version: string | null
  year: number
  vin: string | null
  engine: string | null
  createdByName: string | null
  updatedByName: string | null
  createdAt: string
  updatedAt: string
  nextService: {
    date: string | null
    km: number | null
  } | null
  visits: VehicleDetailVisit[]
}

/**
 * Returns `true` when editing a vehicle's plate changes its canonical identifier.
 */
export function hasPlateChanged(
  originalPlate: string,
  nextPlate: string
): boolean {
  const normalizedOriginal = normalizePlate(originalPlate)
  const normalizedNext = normalizePlate(nextPlate)
  if (!normalizedOriginal || !normalizedNext) {
    return false
  }
  return normalizedOriginal !== normalizedNext
}

/**
 * Returns `true` when the vehicle make represents the locked `"Otra"` option.
 */
export function isOtherVehicleMake(make: {
  name: string
  is_locked?: boolean
}): boolean {
  return Boolean(make.is_locked) || make.name.trim().toLowerCase() === "otra"
}

/**
 * Resolves the display make name, preferring `makeOther` when the locked `"Otra"`
 * make is selected.
 */
export function resolveVehicleMakeName(
  make: { name: string; is_locked: boolean } | null | undefined,
  makeOther: string | null
): string {
  if (!make) {
    return makeOther?.trim() || "Sin marca"
  }
  if (isOtherVehicleMake(make)) {
    const trimmedOther = makeOther?.trim()
    if (trimmedOther) {
      return trimmedOther
    }
  }
  return make.name
}

/**
 * Formats `"Make Model Version · Year"` cleanly for vehicle headers and table rows.
 */
export function formatVehicleTitle(vehicle: {
  make: string
  model: string
  version?: string | null
  year: number
}): string {
  const base = [vehicle.make, vehicle.model, vehicle.version?.trim()]
    .filter(Boolean)
    .join(" ")
  return `${base} · ${vehicle.year}`
}

function getSingleParam(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) {
    return value[0]
  }
  return value
}

/**
 * Normalizes `/admin/vehiculos` URL search parameters.
 */
export function parseVehiclesListParams(params: {
  q?: string | string[]
  sort?: string | string[]
  dir?: string | string[]
  page?: string | string[]
}): {
  query: string
  sort: VehicleSortField
  dir: VehicleSortDir
  page: number
} {
  const query = getSingleParam(params.q)?.trim() ?? ""
  const rawSort = getSingleParam(params.sort)
  const validSorts: readonly VehicleSortField[] = [
    "last_visit",
    "plate",
    "vehicle",
    "last_km",
    "next_service",
  ]
  const sort: VehicleSortField = validSorts.includes(
    rawSort as VehicleSortField
  )
    ? (rawSort as VehicleSortField)
    : "last_visit"

  const rawDir = getSingleParam(params.dir)
  const defaultDir: VehicleSortDir =
    sort === "last_visit" || sort === "last_km" ? "desc" : "asc"
  const dir: VehicleSortDir =
    rawDir === "asc" || rawDir === "desc" ? rawDir : defaultDir

  const rawPage = Number(getSingleParam(params.page))
  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1

  return { query, sort, dir, page }
}
