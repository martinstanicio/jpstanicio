import { z } from "zod"

export const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("NEXT_PUBLIC_SUPABASE_URL debe ser una URL válida"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY es obligatorio"),
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY es obligatorio"),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url("NEXT_PUBLIC_SITE_URL debe ser una URL válida"),
  NEXT_PUBLIC_RELATED_SITE_URL: z
    .string()
    .url("NEXT_PUBLIC_RELATED_SITE_URL debe ser una URL válida"),
})

export type PublicEnv = z.infer<typeof publicEnvSchema>
