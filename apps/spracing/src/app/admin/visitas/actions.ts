"use server"

import {
  type VisitFormInput,
  normalizePlate,
  visitFormSchema,
} from "@workspace/core"
import { createServerClient } from "@workspace/supabase/server"
import { revalidatePath } from "next/cache"

export type VisitActionError = {
  ok: false
  code: "VALIDATION" | "AUTH" | "NOT_FOUND" | "UNKNOWN"
  error: string
  fieldErrors?: Record<string, string>
}

export type CreateVisitResult =
  { ok: true; id: string; plate: string } | VisitActionError

export type UpdateVisitResult =
  { ok: true; id: string; plate: string } | VisitActionError

export type SoftDeleteVisitResult = { ok: true } | VisitActionError

function normalizeOptionalText(
  value: string | null | undefined
): string | null {
  if (value === null || value === undefined) {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function extractFieldErrors(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>
): Record<string, string> {
  const fieldErrors: Record<string, string> = {}
  for (const issue of issues) {
    if (issue.path.length === 0) {
      continue
    }
    const key = issue.path.map((segment) => String(segment)).join(".")
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message
    }
  }
  return fieldErrors
}

function revalidateVisitRoutes(plate: string, visitId?: string) {
  revalidatePath("/admin")
  revalidatePath("/admin/vehiculos")
  const normalized = normalizePlate(plate)
  if (normalized) {
    revalidatePath(`/admin/vehiculos/${normalized}`)
    revalidatePath(`/historial/${normalized}`)
  }
  if (visitId) {
    revalidatePath(`/admin/visitas/${visitId}`)
  }
}

/**
 * Validates and registers a new service visit with its items and assigned mechanics.
 */
export async function createVisitAction(
  vehicleId: string,
  input: VisitFormInput
): Promise<CreateVisitResult> {
  if (!vehicleId.trim()) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "Vehículo inválido.",
    }
  }

  const parsed = visitFormSchema.safeParse(input)
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? "Revisá los datos de la visita."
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

  const { data: vehicle, error: vehicleError } = await supabase
    .from("vehicles")
    .select("id, plate")
    .eq("id", vehicleId)
    .is("deleted_at", null)
    .maybeSingle()

  if (vehicleError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos verificar el vehículo. Intentá de nuevo.",
    }
  }

  if (!vehicle) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "No encontramos el vehículo o fue eliminado.",
    }
  }

  const uniqueCategoryIds = Array.from(
    new Set(parsed.data.items.map((item) => item.categoryId))
  )
  const { data: categories, error: categoriesError } = await supabase
    .from("work_categories")
    .select("id, archived_at")
    .in("id", uniqueCategoryIds)

  if (categoriesError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos verificar las categorías seleccionadas.",
    }
  }

  const activeCategoryIds = new Set(
    (categories ?? [])
      .filter((row) => row.archived_at === null)
      .map((row) => row.id)
  )
  const invalidItemIndex = parsed.data.items.findIndex(
    (item) => !activeCategoryIds.has(item.categoryId)
  )
  if (invalidItemIndex !== -1) {
    return {
      ok: false,
      code: "VALIDATION",
      error: "Seleccioná una categoría válida.",
      fieldErrors: {
        [`items.${invalidItemIndex}.categoryId`]:
          "Seleccioná una categoría válida.",
      },
    }
  }

  const uniqueMechanicIds = Array.from(new Set(parsed.data.mechanicIds))
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id")
    .in("id", uniqueMechanicIds)

  if (profilesError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos verificar los mecánicos seleccionados.",
    }
  }

  const validProfileIds = new Set((profiles ?? []).map((row) => row.id))
  if (uniqueMechanicIds.some((id) => !validProfileIds.has(id))) {
    return {
      ok: false,
      code: "VALIDATION",
      error: "Seleccioná al menos un mecánico válido.",
      fieldErrors: {
        mechanicIds: "Seleccioná al menos un mecánico válido.",
      },
    }
  }

  const { data: insertedVisit, error: insertVisitError } = await supabase
    .from("visits")
    .insert({
      vehicle_id: vehicle.id,
      visit_date: parsed.data.visitDate,
      odometer_km: parsed.data.odometerKm,
      next_service_km: parsed.data.nextServiceKm ?? null,
      next_service_date: normalizeOptionalText(parsed.data.nextServiceDate),
      internal_note: normalizeOptionalText(parsed.data.internalNote),
    })
    .select("id")
    .single()

  if (insertVisitError || !insertedVisit) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos guardar la visita. Intentá de nuevo.",
    }
  }

  const itemsPayload = parsed.data.items.map((item, index) => ({
    visit_id: insertedVisit.id,
    position: index,
    category_id: item.categoryId,
    description: normalizeOptionalText(item.description),
    parts: normalizeOptionalText(item.parts),
  }))

  const { error: itemsError } = await supabase
    .from("visit_items")
    .insert(itemsPayload)

  if (itemsError) {
    await supabase.rpc("soft_delete_visit", { p_visit_id: insertedVisit.id })
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos guardar los trabajos realizados. Intentá de nuevo.",
    }
  }

  const mechanicsPayload = uniqueMechanicIds.map((profileId) => ({
    visit_id: insertedVisit.id,
    profile_id: profileId,
  }))

  const { error: mechanicsError } = await supabase
    .from("visit_mechanics")
    .insert(mechanicsPayload)

  if (mechanicsError) {
    await supabase.rpc("soft_delete_visit", { p_visit_id: insertedVisit.id })
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos asignar los mecánicos de la visita. Intentá de nuevo.",
    }
  }

  revalidateVisitRoutes(vehicle.plate, insertedVisit.id)

  return {
    ok: true,
    id: insertedVisit.id,
    plate: vehicle.plate,
  }
}

/**
 * Validates and updates an active visit, replacing its items and mechanics cleanly.
 */
export async function updateVisitAction(
  visitId: string,
  input: VisitFormInput
): Promise<UpdateVisitResult> {
  if (!visitId.trim()) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "Visita inválida.",
    }
  }

  const parsed = visitFormSchema.safeParse(input)
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? "Revisá los datos de la visita."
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

  const { data: existingVisit, error: visitError } = await supabase
    .from("visits")
    .select("id, vehicle_id, vehicles(id, plate, deleted_at)")
    .eq("id", visitId)
    .is("deleted_at", null)
    .maybeSingle()

  if (visitError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos cargar la visita actual. Intentá de nuevo.",
    }
  }

  const linkedVehicle = existingVisit?.vehicles ?? null

  if (!existingVisit || !linkedVehicle || linkedVehicle.deleted_at !== null) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "No encontramos la visita o fue eliminada.",
    }
  }

  const { data: existingItemRows } = await supabase
    .from("visit_items")
    .select("category_id")
    .eq("visit_id", visitId)

  const previouslyUsedCategoryIds = new Set(
    (existingItemRows ?? []).map((row) => row.category_id)
  )

  const uniqueCategoryIds = Array.from(
    new Set(parsed.data.items.map((item) => item.categoryId))
  )
  const { data: categories, error: categoriesError } = await supabase
    .from("work_categories")
    .select("id, archived_at")
    .in("id", uniqueCategoryIds)

  if (categoriesError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos verificar las categorías seleccionadas.",
    }
  }

  const allowedCategoryIds = new Set(
    (categories ?? [])
      .filter(
        (row) =>
          row.archived_at === null || previouslyUsedCategoryIds.has(row.id)
      )
      .map((row) => row.id)
  )
  const invalidItemIndex = parsed.data.items.findIndex(
    (item) => !allowedCategoryIds.has(item.categoryId)
  )
  if (invalidItemIndex !== -1) {
    return {
      ok: false,
      code: "VALIDATION",
      error: "Seleccioná una categoría válida.",
      fieldErrors: {
        [`items.${invalidItemIndex}.categoryId`]:
          "Seleccioná una categoría válida.",
      },
    }
  }

  const uniqueMechanicIds = Array.from(new Set(parsed.data.mechanicIds))
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id")
    .in("id", uniqueMechanicIds)

  if (profilesError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos verificar los mecánicos seleccionados.",
    }
  }

  const validProfileIds = new Set((profiles ?? []).map((row) => row.id))
  if (uniqueMechanicIds.some((id) => !validProfileIds.has(id))) {
    return {
      ok: false,
      code: "VALIDATION",
      error: "Seleccioná al menos un mecánico válido.",
      fieldErrors: {
        mechanicIds: "Seleccioná al menos un mecánico válido.",
      },
    }
  }

  const { error: updateVisitError } = await supabase
    .from("visits")
    .update({
      visit_date: parsed.data.visitDate,
      odometer_km: parsed.data.odometerKm,
      next_service_km: parsed.data.nextServiceKm ?? null,
      next_service_date: normalizeOptionalText(parsed.data.nextServiceDate),
      internal_note: normalizeOptionalText(parsed.data.internalNote),
    })
    .eq("id", visitId)
    .is("deleted_at", null)

  if (updateVisitError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos actualizar la visita. Intentá de nuevo.",
    }
  }

  const { error: deleteItemsError } = await supabase
    .from("visit_items")
    .delete()
    .eq("visit_id", visitId)

  if (deleteItemsError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos actualizar los trabajos realizados.",
    }
  }

  const itemsPayload = parsed.data.items.map((item, index) => ({
    visit_id: visitId,
    position: index,
    category_id: item.categoryId,
    description: normalizeOptionalText(item.description),
    parts: normalizeOptionalText(item.parts),
  }))

  const { error: insertItemsError } = await supabase
    .from("visit_items")
    .insert(itemsPayload)

  if (insertItemsError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos guardar los trabajos realizados actualizados.",
    }
  }

  const { error: deleteMechanicsError } = await supabase
    .from("visit_mechanics")
    .delete()
    .eq("visit_id", visitId)

  if (deleteMechanicsError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos actualizar los mecánicos asignados.",
    }
  }

  const mechanicsPayload = uniqueMechanicIds.map((profileId) => ({
    visit_id: visitId,
    profile_id: profileId,
  }))

  const { error: insertMechanicsError } = await supabase
    .from("visit_mechanics")
    .insert(mechanicsPayload)

  if (insertMechanicsError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos guardar los mecánicos actualizados.",
    }
  }

  revalidateVisitRoutes(linkedVehicle.plate, visitId)

  return {
    ok: true,
    id: visitId,
    plate: linkedVehicle.plate,
  }
}

/**
 * Soft-deletes a visit via the `soft_delete_visit` RPC (never hard-deletes).
 */
export async function softDeleteVisitAction(
  visitId: string,
  plate?: string
): Promise<SoftDeleteVisitResult> {
  if (!visitId.trim()) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "Visita inválida.",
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
    "soft_delete_visit",
    {
      p_visit_id: visitId,
    }
  )

  if (rpcError) {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "No pudimos eliminar la visita. Intentá de nuevo.",
    }
  }

  if (!deleted) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "No encontramos la visita o ya fue eliminada.",
    }
  }

  revalidateVisitRoutes(plate ?? "", visitId)

  return { ok: true }
}
