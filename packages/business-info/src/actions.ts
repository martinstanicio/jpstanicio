"use server"

import { createServerClient } from "@workspace/supabase/server"
import { revalidatePath } from "next/cache"

export type UpdateDisplayNameResult =
  { ok: true; displayName: string } | { ok: false; error: string }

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
