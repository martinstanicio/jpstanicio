import { createBrowserClient as createSupabaseBrowserClient } from "@supabase/ssr"
import type { Database } from "./database.types"
import { getSupabasePublicEnv } from "./env"

/**
 * Creates a typed Supabase browser client for Client Components.
 */
export function createBrowserClient() {
  const { url, key } = getSupabasePublicEnv()
  return createSupabaseBrowserClient<Database>(url, key)
}
