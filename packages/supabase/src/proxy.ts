import { createServerClient as createSupabaseServerClient } from "@supabase/ssr"
import type { User } from "@supabase/supabase-js"
import { type NextRequest, NextResponse } from "next/server.js"
import type { Database } from "./database.types.js"
import { getSupabasePublicEnv } from "./env.js"

export type SessionUpdateResult = {
  response: NextResponse
  user: User | null
}

/**
 * Refreshes the Supabase auth session on incoming requests and returns the updated response and user.
 */
export async function updateSession(
  request: NextRequest
): Promise<SessionUpdateResult> {
  const { url, key } = getSupabasePublicEnv()
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createSupabaseServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value)
        }
        supabaseResponse = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) {
          supabaseResponse.cookies.set(name, value, options)
        }
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  return {
    response: supabaseResponse,
    user,
  }
}
