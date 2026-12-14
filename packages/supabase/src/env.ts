import { publicEnvSchema } from "@workspace/core"

const supabaseEnvSchema = publicEnvSchema.pick({
  NEXT_PUBLIC_SUPABASE_URL: true,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: true,
})

/**
 * Reads and validates the public Supabase URL and publishable/anon key.
 * Uses static `process.env.NEXT_PUBLIC_*` lookups so Next.js can inline them in client bundles.
 */
export function getSupabasePublicEnv(): { url: string; key: string } {
  const parsed = supabaseEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  })

  return {
    url: parsed.NEXT_PUBLIC_SUPABASE_URL,
    key: parsed.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  }
}
