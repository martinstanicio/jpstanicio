"use server"

import {
  type BusinessInfoFormInput,
  businessInfoFormSchema,
  validateHoursNoOverlap,
} from "@workspace/core"
import type { BusinessSlug } from "@workspace/supabase"
import { createServerClient } from "@workspace/supabase/server"
import { revalidatePath, revalidateTag } from "next/cache"
import { getBusinessInfoTag } from "./queries"

export type SaveBusinessInfoResult = { ok: true } | { ok: false; error: string }
export type UpdateDisplayNameResult =
  { ok: true; displayName: string } | { ok: false; error: string }

function normalizeOptionalText(
  value: string | null | undefined
): string | null {
  if (value === null || value === undefined) {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function isValidSlug(slug: string): slug is BusinessSlug {
  return slug === "spracing" || slug === "elnuevopalacio"
}

/**
 * Validates and persists a business's location, contact fields, and weekly
 * opening hours, then revalidates the `business-info-${slug}` cache tag.
 */
export async function saveBusinessInfoAction(
  slug: BusinessSlug,
  input: BusinessInfoFormInput
): Promise<SaveBusinessInfoResult> {
  if (!isValidSlug(slug)) {
    return { ok: false, error: "Negocio inválido." }
  }

  const parsed = businessInfoFormSchema.safeParse(input)
  if (!parsed.success) {
    const firstError =
      parsed.error.issues[0]?.message ?? "Revisá los datos ingresados."
    return { ok: false, error: firstError }
  }

  const overlapError = validateHoursNoOverlap(parsed.data.hours)
  if (overlapError) {
    return { ok: false, error: overlapError }
  }

  const supabase = await createServerClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false, error: "Tu sesión expiró. Volvé a ingresar." }
  }

  const { error: updateError } = await supabase
    .from("businesses")
    .update({
      address: normalizeOptionalText(parsed.data.address),
      place_id: normalizeOptionalText(parsed.data.placeId),
      lat: parsed.data.lat ?? null,
      lng: parsed.data.lng ?? null,
      phone: normalizeOptionalText(parsed.data.phone),
      whatsapp_number: normalizeOptionalText(parsed.data.whatsappNumber),
      whatsapp_message: normalizeOptionalText(parsed.data.whatsappMessage),
    })
    .eq("slug", slug)

  if (updateError) {
    return {
      ok: false,
      error: "No pudimos guardar los datos del negocio. Intentá de nuevo.",
    }
  }

  const { error: deleteError } = await supabase
    .from("business_hours")
    .delete()
    .eq("business_slug", slug)

  if (deleteError) {
    return {
      ok: false,
      error: "No pudimos actualizar los horarios. Intentá de nuevo.",
    }
  }

  if (parsed.data.hours.length > 0) {
    const rows = parsed.data.hours.map((range) => ({
      business_slug: slug,
      weekday: range.weekday,
      opens_at: range.opensAt.slice(0, 5),
      closes_at: range.closesAt.slice(0, 5),
    }))

    const { error: insertError } = await supabase
      .from("business_hours")
      .insert(rows)

    if (insertError) {
      return {
        ok: false,
        error:
          "No pudimos guardar los horarios. Verificá que no se superpongan.",
      }
    }
  }

  revalidateTag(getBusinessInfoTag(slug), { expire: 0 })
  revalidatePath("/")
  revalidatePath("/admin/negocio")

  return { ok: true }
}

/**
 * Updates the signed-in staff member's display name in `public.profiles`.
 */
export async function updateDisplayNameAction(
  displayName: string
): Promise<UpdateDisplayNameResult> {
  const trimmed = displayName.trim()
  if (trimmed.length === 0) {
    return { ok: false, error: "Ingresá un nombre para mostrar." }
  }
  if (trimmed.length > 80) {
    return {
      ok: false,
      error: "El nombre no puede superar los 80 caracteres.",
    }
  }

  const supabase = await createServerClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    return { ok: false, error: "Tu sesión expiró. Volvé a ingresar." }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: trimmed })
    .eq("id", user.id)

  if (error) {
    return {
      ok: false,
      error: "No pudimos actualizar tu nombre. Intentá de nuevo.",
    }
  }

  revalidatePath("/admin", "layout")

  return { ok: true, displayName: trimmed }
}
