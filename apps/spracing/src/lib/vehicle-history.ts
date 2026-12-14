import type { PublicVehicleHistory } from "@workspace/supabase"
import { createServerClient } from "@workspace/supabase/server"

function isPublicVehicleHistory(value: unknown): value is PublicVehicleHistory {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false
  }
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.plate === "string" &&
    typeof candidate.make === "string" &&
    typeof candidate.model === "string" &&
    typeof candidate.year === "number" &&
    Array.isArray(candidate.visits)
  )
}

/**
 * Queries the public `get_vehicle_history` RPC for a canonical plate.
 * Returns `null` when no active vehicle matches or when Supabase env vars are absent.
 */
export async function loadVehicleHistory(
  plate: string
): Promise<PublicVehicleHistory | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!url || !key) {
    return null
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase.rpc("get_vehicle_history", {
    p_plate: plate,
  })

  if (error) {
    throw new Error(
      `Failed to load vehicle history for "${plate}": ${error.message}`
    )
  }

  return isPublicVehicleHistory(data) ? data : null
}
