import { createServerClient } from "@workspace/supabase/server"

export type StaffSessionUser = {
  id: string
  email?: string
}

/**
 * Softly reads the current Supabase user for layout chrome without redirecting.
 * Returns `null` when unauthenticated or when Supabase env vars are absent during CI builds.
 */
export async function getAuthenticatedUser(): Promise<StaffSessionUser | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!url || !key) {
    return null
  }

  try {
    const supabase = await createServerClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()
    if (error || !user) {
      return null
    }
    return { id: user.id, email: user.email }
  } catch {
    return null
  }
}

/**
 * Resolves the signed-in staff member's display name from `public.profiles`.
 */
export async function getStaffDisplayName(
  user: StaffSessionUser
): Promise<string> {
  const fallback = user.email?.split("@")[0]?.trim() || "Usuario"

  try {
    const supabase = await createServerClient()
    const { data } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle()

    const name = data?.display_name?.trim()
    return name && name.length > 0 ? name : fallback
  } catch {
    return fallback
  }
}
