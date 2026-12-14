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

function normalizeOptionalText(
  value: string | null | undefined
): string | undefined {
  if (value === null || value === undefined) {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

function isValidSlug(slug: string): slug is BusinessSlug {
  return slug === "spracing" || slug === "elnuevopalacio"
}

/**
 * Validates and atomically persists a business's location, contact fields, and
 * weekly opening hours via the `save_business_info` RPC, then revalidates the
 * `business-info-${slug}` cache tag. Intended to be called from an app-local
 * `"use server"` action that binds `slug` server-side.
 */
export async function saveBusinessInfo(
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

  const hoursPayload = parsed.data.hours.map((range) => ({
    weekday: range.weekday,
    opens_at: range.opensAt.slice(0, 5),
    closes_at: range.closesAt.slice(0, 5),
  }))

  const { error: rpcError } = await supabase.rpc("save_business_info", {
    p_slug: slug,
    p_address: normalizeOptionalText(parsed.data.address),
    p_place_id: normalizeOptionalText(parsed.data.placeId),
    p_lat: parsed.data.lat ?? undefined,
    p_lng: parsed.data.lng ?? undefined,
    p_phone: normalizeOptionalText(parsed.data.phone),
    p_whatsapp_number: normalizeOptionalText(parsed.data.whatsappNumber),
    p_whatsapp_message: normalizeOptionalText(parsed.data.whatsappMessage),
    p_hours: hoursPayload,
  })

  if (rpcError) {
    return {
      ok: false,
      error:
        rpcError.code === "23P01"
          ? "No pudimos guardar los horarios. Verificá que no se superpongan."
          : "No pudimos guardar los datos del negocio. Intentá de nuevo.",
    }
  }

  revalidateTag(getBusinessInfoTag(slug), { expire: 0 })
  revalidatePath("/")
  revalidatePath("/admin/negocio")

  return { ok: true }
}
