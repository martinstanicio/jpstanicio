import type {
  DashboardPeriod,
  DashboardSeriesMode,
  DashboardStats,
} from "@workspace/supabase"
import { createServerClient } from "@workspace/supabase/server"
import { EMPTY_DASHBOARD_STATS, parseDashboardStats } from "@/lib/dashboard"

/**
 * Loads operational dashboard metrics for SP Racing via `get_dashboard_stats`.
 */
export async function loadDashboardStats(
  period: DashboardPeriod,
  seriesMode: DashboardSeriesMode
): Promise<DashboardStats> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
  if (!url || !key) {
    return EMPTY_DASHBOARD_STATS
  }

  const supabase = await createServerClient()
  const { data, error } = await supabase.rpc("get_dashboard_stats", {
    p_period: period,
    p_series_mode: seriesMode,
  })

  if (error) {
    throw new Error(`Failed to load dashboard stats: ${error.message}`)
  }

  return parseDashboardStats(data)
}
