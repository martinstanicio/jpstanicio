"use server"

import {
  type VehicleFormInput,
  formatPlateDisplay,
  normalizePlate,
  vehicleFormSchema,
} from "@workspace/core"
import { createServerClient } from "@workspace/supabase/server"
import { revalidatePath } from "next/cache"
import { hasPlateChanged, isOtherVehicleMake } from "@/lib/vehicles"

export type VehicleActionError =
  | {
      ok: false
      code: "DUPLICATE_PLATE"
      error: string
      conflictPlate: string
      existingVehicleHref: string
    }
  | {
      ok: false
      code?: "VALIDATION" | "AUTH" | "NOT_FOUND" | "UNKNOWN"
      error: string
      fieldErrors?: Record<string, string>
    }

export type CreateVehicleResult =
  { ok: true; id: string; plate: string } | VehicleActionError

export type UpdateVehicleResult =
  | {
      ok: true
      id: string
      plate: string
      previousPlate: string
      hasPlateChanged: boolean
    }
  | VehicleActionError

export type SoftDeleteVehicleResult = { ok: true } | VehicleActionError

function normalizeOptionalText(
  value: string | null | undefined
): string | null {
  if (value === null || value === undefined) {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function buildDuplicatePlateError(plate: string): VehicleActionError {
  return {
    ok: false,
    code: "DUPLICATE_PLATE",
    error: `Ya existe un vehículo activo con la patente ${formatPlateDisplay(plate)}.`,
    conflictPlate: plate,
    existingVehicleHref: `/admin/vehiculos/${encodeURIComponent(plate)}`,
  }
}

function extractFieldErrors(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>
): Record<string, string> {
  const fieldErrors: Record<string, string> = {}
  for (const issue of issues) {
    const key = issue.path[0]
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message
    }
  }
  return fieldErrors
}

/**
 * Validates and creates a new active vehicle record.
 * Rejects duplicate active plates with a structured conflict linking to the existing vehicle.
 */
export async function createVehicleAction(
  input: VehicleFormInput
): Promise<CreateVehicleResult> {
  const parsed = vehicleFormSchema.safeParse(input)
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? "Revisá los datos del vehículo."
    return {
      ok: false,
      code: "VALIDATION",
      error: firstMessage,
      fieldErrors: extractFieldErrors(parsed.error.issues),
    }
  }

  const supabase = await createServerClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      ok: false,
      code: "AUTH",
      error: "Tu sesión expiró. Volvé a ingresar.",
    }
  }

  const { data: make, error: makeError } = await supabase
    .from("vehicle_makes")
    .select("id, name, is_locked, archived_at")
    .eq("id", parsed.data.makeId)
    .maybeSingle()

  if (makeError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos verificar la marca seleccionada. Intentá de nuevo.",
    }
  }

  if (!make || make.archived_at != null) {
    return {
      ok: false,
      code: "VALIDATION",
      error: "Seleccioná una marca válida.",
      fieldErrors: { makeId: "Seleccioná una marca válida." },
    }
  }

  const isOther = isOtherVehicleMake(make)
  const makeOther = isOther
    ? normalizeOptionalText(parsed.data.makeOther)
    : null
  if (isOther && !makeOther) {
    return {
      ok: false,
      code: "VALIDATION",
      error: "Ingresá la marca del vehículo",
      fieldErrors: { makeOther: "Ingresá la marca del vehículo" },
    }
  }

  const { data: existing, error: existingError } = await supabase
    .from("vehicles")
    .select("id, plate")
    .eq("plate", parsed.data.plate)
    .is("deleted_at", null)
    .maybeSingle()

  if (existingError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos verificar si la patente ya existe. Intentá de nuevo.",
    }
  }

  if (existing) {
    return buildDuplicatePlateError(existing.plate)
  }

  const { data: inserted, error: insertError } = await supabase
    .from("vehicles")
    .insert({
      plate: parsed.data.plate,
      make_id: make.id,
      make_other: makeOther,
      model: parsed.data.model.trim(),
      version: normalizeOptionalText(parsed.data.version),
      year: parsed.data.year,
      vin: normalizeOptionalText(parsed.data.vin),
      engine: normalizeOptionalText(parsed.data.engine),
    })
    .select("id, plate")
    .single()

  if (insertError) {
    if (insertError.code === "23505") {
      return buildDuplicatePlateError(parsed.data.plate)
    }
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos guardar el vehículo. Intentá de nuevo.",
    }
  }

  revalidatePath("/admin")
  revalidatePath("/admin/vehiculos")
  revalidatePath(`/admin/vehiculos/${inserted.plate}`)
  revalidatePath(`/historial/${inserted.plate}`)

  return {
    ok: true,
    id: inserted.id,
    plate: inserted.plate,
  }
}

/**
 * Validates and updates an active vehicle record.
 * Flags `hasPlateChanged` when the canonical plate changes and revalidates both old and new routes.
 */
export async function updateVehicleAction(
  vehicleId: string,
  input: VehicleFormInput
): Promise<UpdateVehicleResult> {
  if (!vehicleId.trim()) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "Vehículo inválido.",
    }
  }

  const parsed = vehicleFormSchema.safeParse(input)
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? "Revisá los datos del vehículo."
    return {
      ok: false,
      code: "VALIDATION",
      error: firstMessage,
      fieldErrors: extractFieldErrors(parsed.error.issues),
    }
  }

  const supabase = await createServerClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      ok: false,
      code: "AUTH",
      error: "Tu sesión expiró. Volvé a ingresar.",
    }
  }

  const { data: currentVehicle, error: currentError } = await supabase
    .from("vehicles")
    .select("id, plate")
    .eq("id", vehicleId)
    .is("deleted_at", null)
    .maybeSingle()

  if (currentError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos cargar el vehículo actual. Intentá de nuevo.",
    }
  }

  if (!currentVehicle) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "No encontramos el vehículo o fue eliminado.",
    }
  }

  const { data: make, error: makeError } = await supabase
    .from("vehicle_makes")
    .select("id, name, is_locked")
    .eq("id", parsed.data.makeId)
    .maybeSingle()

  if (makeError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos verificar la marca seleccionada. Intentá de nuevo.",
    }
  }

  if (!make) {
    return {
      ok: false,
      code: "VALIDATION",
      error: "Seleccioná una marca válida.",
      fieldErrors: { makeId: "Seleccioná una marca válida." },
    }
  }

  const isOther = isOtherVehicleMake(make)
  const makeOther = isOther
    ? normalizeOptionalText(parsed.data.makeOther)
    : null
  if (isOther && !makeOther) {
    return {
      ok: false,
      code: "VALIDATION",
      error: "Ingresá la marca del vehículo",
      fieldErrors: { makeOther: "Ingresá la marca del vehículo" },
    }
  }

  const plateChanged = hasPlateChanged(currentVehicle.plate, parsed.data.plate)

  if (plateChanged) {
    const { data: conflict, error: conflictError } = await supabase
      .from("vehicles")
      .select("id, plate")
      .eq("plate", parsed.data.plate)
      .neq("id", vehicleId)
      .is("deleted_at", null)
      .maybeSingle()

    if (conflictError) {
      return {
        ok: false,
        code: "UNKNOWN",
        error: "No pudimos verificar la disponibilidad de la patente.",
      }
    }

    if (conflict) {
      return buildDuplicatePlateError(conflict.plate)
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from("vehicles")
    .update({
      plate: parsed.data.plate,
      make_id: make.id,
      make_other: makeOther,
      model: parsed.data.model.trim(),
      version: normalizeOptionalText(parsed.data.version),
      year: parsed.data.year,
      vin: normalizeOptionalText(parsed.data.vin),
      engine: normalizeOptionalText(parsed.data.engine),
    })
    .eq("id", vehicleId)
    .is("deleted_at", null)
    .select("id, plate")
    .single()

  if (updateError) {
    if (updateError.code === "23505") {
      return buildDuplicatePlateError(parsed.data.plate)
    }
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos actualizar el vehículo. Intentá de nuevo.",
    }
  }

  revalidatePath("/admin")
  revalidatePath("/admin/vehiculos")
  revalidatePath(`/admin/vehiculos/${updated.plate}`)
  revalidatePath(`/historial/${updated.plate}`)
  if (plateChanged) {
    revalidatePath(`/admin/vehiculos/${currentVehicle.plate}`)
    revalidatePath(`/historial/${currentVehicle.plate}`)
  }

  return {
    ok: true,
    id: updated.id,
    plate: updated.plate,
    previousPlate: currentVehicle.plate,
    hasPlateChanged: plateChanged,
  }
}

/**
 * Soft-deletes a vehicle via the `soft_delete_vehicle` RPC (never hard-deletes).
 */
export async function softDeleteVehicleAction(
  vehicleId: string,
  plate?: string
): Promise<SoftDeleteVehicleResult> {
  if (!vehicleId.trim()) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "Vehículo inválido.",
    }
  }

  const supabase = await createServerClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return {
      ok: false,
      code: "AUTH",
      error: "Tu sesión expiró. Volvé a ingresar.",
    }
  }

  const { data: deleted, error: rpcError } = await supabase.rpc(
    "soft_delete_vehicle",
    {
      p_vehicle_id: vehicleId,
    }
  )

  if (rpcError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos eliminar el vehículo. Intentá de nuevo.",
    }
  }

  if (!deleted) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "No encontramos el vehículo o ya fue eliminado.",
    }
  }

  revalidatePath("/admin")
  revalidatePath("/admin/vehiculos")
  if (plate) {
    const normalized = normalizePlate(plate)
    if (normalized) {
      revalidatePath(`/admin/vehiculos/${normalized}`)
      revalidatePath(`/historial/${normalized}`)
    }
  }

  return { ok: true }
}
