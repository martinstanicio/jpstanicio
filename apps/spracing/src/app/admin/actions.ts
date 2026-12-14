"use server"

import {
  PLATE_VALIDATION_ERROR,
  isValidPlate,
  normalizePlate,
} from "@workspace/core"
import { createServerClient } from "@workspace/supabase/server"
import { redirect } from "next/navigation"

export type ResolvePlateResult = {
  ok: false
  error: string
}

/**
 * Validates and normalizes a raw license plate, checks whether an active vehicle
 * exists, and redirects to `/admin/visitas/nueva?patente=<P>` or
 * `/admin/vehiculos/nuevo?patente=<P>`.
 */
export async function resolvePlateAction(
  rawPlate: string
): Promise<ResolvePlateResult> {
  const normalized = normalizePlate(rawPlate)
  if (!isValidPlate(normalized)) {
    return { ok: false, error: PLATE_VALIDATION_ERROR }
  }

  const supabase = await createServerClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false, error: "Tu sesión expiró. Volvé a ingresar." }
  }

  const { data: vehicle, error } = await supabase
    .from("vehicles")
    .select("id")
    .eq("plate", normalized)
    .is("deleted_at", null)
    .maybeSingle()

  if (error) {
    return {
      ok: false,
      error: "No pudimos verificar la patente. Intentá de nuevo.",
    }
  }

  const encodedPlate = encodeURIComponent(normalized)
  if (vehicle) {
    redirect(`/admin/visitas/nueva?patente=${encodedPlate}`)
  }

  redirect(`/admin/vehiculos/nuevo?patente=${encodedPlate}`)
}
