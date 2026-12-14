import { createClient } from "@supabase/supabase-js"
import { type BusinessHourRange, publicEnvSchema } from "@workspace/core"
import type { BusinessSlug, Database } from "@workspace/supabase"
import { unstable_cache } from "next/cache"

export type BusinessInfo = {
  slug: BusinessSlug
  name: string
  address: string | null
  placeId: string | null
  lat: number | null
  lng: number | null
  phone: string | null
  whatsappNumber: string | null
  whatsappMessage: string | null
  hours: BusinessHourRange[]
}

const DEFAULT_BUSINESS_NAMES: Record<BusinessSlug, string> = {
  spracing: "SP Racing",
  elnuevopalacio: "El Nuevo Palacio",
}

const supabasePublicEnvSchema = publicEnvSchema.pick({
  NEXT_PUBLIC_SUPABASE_URL: true,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: true,
})

function normalizeTimeHHMM(value: string): string {
  return value.trim().slice(0, 5)
}

export function getBusinessInfoTag(slug: BusinessSlug): string {
  return `business-info-${slug}`
}

async function fetchBusinessInfoUncached(
  slug: BusinessSlug
): Promise<BusinessInfo> {
  const {
    NEXT_PUBLIC_SUPABASE_URL: url,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
  } = supabasePublicEnvSchema.parse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  })

  const supabase = createClient<Database>(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })

  const [businessResult, hoursResult] = await Promise.all([
    supabase
      .from("businesses")
      .select(
        "slug, name, address, place_id, lat, lng, phone, whatsapp_number, whatsapp_message"
      )
      .eq("slug", slug)
      .maybeSingle(),
    supabase
      .from("business_hours")
      .select("weekday, opens_at, closes_at")
      .eq("business_slug", slug)
      .order("weekday", { ascending: true })
      .order("opens_at", { ascending: true }),
  ])

  if (businessResult.error) {
    throw new Error(
      `Failed to load business info for "${slug}": ${businessResult.error.message}`
    )
  }

  if (hoursResult.error) {
    throw new Error(
      `Failed to load business hours for "${slug}": ${hoursResult.error.message}`
    )
  }

  const row = businessResult.data
  const hours: BusinessHourRange[] = (hoursResult.data ?? []).map((item) => ({
    weekday: item.weekday,
    opensAt: normalizeTimeHHMM(item.opens_at),
    closesAt: normalizeTimeHHMM(item.closes_at),
  }))

  return {
    slug,
    name: row?.name ?? DEFAULT_BUSINESS_NAMES[slug],
    address: row?.address ?? null,
    placeId: row?.place_id ?? null,
    lat: row?.lat ?? null,
    lng: row?.lng ?? null,
    phone: row?.phone ?? null,
    whatsappNumber: row?.whatsapp_number ?? null,
    whatsappMessage: row?.whatsapp_message ?? null,
    hours,
  }
}

/**
 * Loads public business contact info and weekly opening hours, cached with
 * tag `business-info-${slug}` for on-demand revalidation from `/admin/negocio`.
 */
export async function getBusinessInfo(
  slug: BusinessSlug
): Promise<BusinessInfo> {
  const cachedFetch = unstable_cache(
    () => fetchBusinessInfoUncached(slug),
    ["business-info", slug],
    {
      tags: [getBusinessInfoTag(slug)],
      revalidate: 3600,
    }
  )

  return cachedFetch()
}
