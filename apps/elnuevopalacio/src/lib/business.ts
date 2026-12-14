import {
  type BusinessInfo,
  getBusinessInfo,
} from "@workspace/business-info/queries"

const FALLBACK_BUSINESS_INFO: BusinessInfo = {
  slug: "elnuevopalacio",
  name: "El Nuevo Palacio",
  address: null,
  placeId: null,
  lat: null,
  lng: null,
  phone: null,
  whatsappNumber: null,
  whatsappMessage: null,
  hours: [],
}

/**
 * Loads cached El Nuevo Palacio business info, falling back gracefully during env-less CI builds.
 */
export async function loadBusinessInfo(): Promise<BusinessInfo> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!url || !key) {
    return FALLBACK_BUSINESS_INFO
  }

  try {
    return await getBusinessInfo("elnuevopalacio")
  } catch {
    return FALLBACK_BUSINESS_INFO
  }
}
