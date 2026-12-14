import { createServerClient as createSupabaseServerClient } from "@supabase/ssr"
import { cookies } from "next/headers.js"
import type { Database } from "./database.types.js"
import { getSupabasePublicEnv } from "./env.js"

/**
 * Creates a per-request typed Supabase client for Server Components and Server Actions.
 */
export async function createServerClient() {
  const { url, key } = getSupabasePublicEnv()
  const cookieStore = await cookies()

  return createSupabaseServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Ignored when called from a Server Component; proxy/middleware handles cookie refresh.
        }
      },
    },
  })
}
