const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export type WorkCategoryOption = {
  id: string
  name: string
  archived_at: string | null
}

export type MechanicOption = {
  id: string
  displayName: string
}

export type VisitVehicleContext = {
  id: string
  plate: string
  makeName: string
  model: string
  version: string | null
  year: number
  lastOdometerKm: number | null
  lastVisitDate: string | null
}

export type VisitFormInitialItem = {
  id?: string
  categoryId: string
  description: string | null
  parts: string | null
}

export type VisitFormInitialData = {
  id: string
  vehicleId: string
  visitDate: string
  odometerKm: number
  nextServiceKm: number | null
  nextServiceDate: string | null
  internalNote: string | null
  items: VisitFormInitialItem[]
  mechanicIds: string[]
}

export type VisitDetailItem = {
  id: string
  categoryId: string
  categoryName: string
  description: string | null
  parts: string | null
}

export type VisitDetailMechanic = {
  id: string
  displayName: string
}

export type VisitDetail = {
  id: string
  vehicleId: string
  plate: string
  makeName: string
  model: string
  version: string | null
  year: number
  visitDate: string
  odometerKm: number
  nextServiceKm: number | null
  nextServiceDate: string | null
  internalNote: string | null
  items: VisitDetailItem[]
  mechanics: VisitDetailMechanic[]
  createdByName: string | null
  updatedByName: string | null
  createdAt: string
  updatedAt: string
  previousOdometerKm: number | null
}

/**
 * Returns `true` when `enteredKm` is strictly lower than `lastRecordedKm`.
 * Used for a non-blocking warning in the visit form (not a validation error).
 */
export function shouldWarnLowerOdometer(
  enteredKm: number | null | undefined,
  lastRecordedKm: number | null | undefined
): boolean {
  if (
    enteredKm === null ||
    enteredKm === undefined ||
    lastRecordedKm === null ||
    lastRecordedKm === undefined
  ) {
    return false
  }

  if (!Number.isFinite(enteredKm) || !Number.isFinite(lastRecordedKm)) {
    return false
  }

  return enteredKm < lastRecordedKm
}

/**
 * Validates UUID v1-v5 string syntax before querying UUID columns.
 */
export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim())
}
